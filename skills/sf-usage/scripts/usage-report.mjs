// Prints a Markdown usage report from T3 Code's local records. Reads only.
// node usage-report.mjs [project id or exact title] [--db <path>] [--rates <path>]
import { readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { parseArgs } from 'node:util'

const DAYS = 30
// Providers whose usage was checked: ../references/t3-records.md says how.
const VERIFIED = new Set(['antigravity', 'claudeAgent', 'codex', 'muse', 'opencode'])
// The price list has these providers' models only under their maker's prefix.
// The same model under another prefix is a reseller's, at its own price.
const MAKERS = { antigravity: 'gemini', muse: 'meta' }
const ROLES = { implementation: 'builder', review: 'reviewer' }
const EFFORT_OPTIONS = ['effort', 'reasoningEffort', 'thought_level', 'variant']
// Token classes, in table order, and each one's rate in the price list.
const CLASSES = [
  ['Uncached in', 'input_cost_per_token'],
  ['Cached in', 'cache_read_input_token_cost'],
  ['Cache write', 'cache_creation_input_token_cost'],
  ['Out', 'output_cost_per_token'],
]

/**
 * The runs started in the range, with their turns' usage and their role.
 *
 * lean: T3 Code's schema is internal, not an API. Everything that reads it is
 * here, so an update that changes it breaks only this. SQLite names a missing
 * table or column; a renamed field inside payload_json only reads as missing.
 */
function readT3(path, project, from, to) {
  const db = new DatabaseSync(path, { readOnly: true })
  try {
    const all = (sql, ...params) => db.prepare(sql).all(...params)
    const T = 'orchestration_v2_projection_'
    db.exec('begin') // one snapshot, since T3 Code may be writing

    let scope = null
    if (project !== undefined) {
      const found = all('select project_id id, title from projection_projects where project_id = ? or title = ?', project, project)
      scope = found.find(p => p.id === project) ?? found[0]
      if (!scope) throw new Error('no project has that id or exact title')
      if (scope.id !== project && found.length > 1) throw new Error('several projects have that title: pass a project id')
    }

    const runs = all(`
      select r.run_id id, r.thread_id thread, r.provider, r.status, r.completed_at ended,
        json_extract(r.payload_json, '$.startedAt') started,
        json_extract(r.payload_json, '$.modelSelection.model') model,
        json_extract(r.payload_json, '$.modelSelection.options') options,
        json_extract(t.payload_json, '$.lineage.parentThreadId') parent
      from ${T}runs r join ${T}threads t on t.thread_id = r.thread_id
      where started >= ? and started <= ? and t.project_id = coalesce(?, t.project_id)
      order by started`, from, to, scope?.id ?? null)

    // Every continuation, since a chain can start before the range.
    const continues = new Map(all(`
      select run_id id, coalesce(json_extract(payload_json, '$.restartContinuationOfRunId'),
        json_extract(payload_json, '$.usageLimitContinuationOfRunId')) earlier
      from ${T}runs where earlier is not null`).map(r => [r.id, r.earlier]))

    const turns = Map.groupBy(all(`
      select a.run_id run, a.attempt_ordinal attempt, json_extract(p.payload_json, '$.turnTokenUsage') usage
      from ${T}run_attempts a left join ${T}provider_turns p on p.run_attempt_id = a.attempt_id`), t => t.run)

    // delegate_task's output is an object or JSON text, depending on the provider.
    const roles = new Map(all(`
      select json_extract(payload_json, '$.input.role') role, json_extract(payload_json, '$.output') output
      from ${T}turn_items
      where type = 'dynamic_tool' and json_extract(payload_json, '$.toolName') like '%delegate_task'`)
      .map(i => [/"childThreadId\\*":\s*\\*"([^"\\]+)/.exec(i.output)?.[1], i.role]))

    const native = Map.groupBy(all(`select run_id run from ${T}subagents where origin = 'provider_native'`), s => s.run)

    return {
      title: scope?.title,
      runs: runs.map(r => {
        const own = turns.get(r.id) ?? []
        let root = r.id
        while (continues.has(root)) root = continues.get(root)
        const role = roles.get(r.thread)
        return {
          root,
          provider: r.provider,
          model: r.model,
          role: r.parent === null ? 'opener' : ROLES[role] ?? role ?? 'unknown',
          effort: JSON.parse(r.options ?? '[]').find(o => EFFORT_OPTIONS.includes(o.id))?.value ?? 'unknown',
          failed: r.status === 'failed' || r.status === 'interrupted',
          retries: Number(continues.has(r.id)) + new Set(own.map(t => t.attempt)).size - (own.length ? 1 : 0),
          ms: r.ended === null ? null : Date.parse(r.ended) - Date.parse(r.started),
          usage: own.map(t => JSON.parse(t.usage)),
          native: native.get(r.id)?.length ?? 0,
        }
      }),
    }
  } finally {
    db.close()
  }
}

function readRates(path) {
  let text
  try {
    text = readFileSync(path, 'utf8')
  } catch (e) {
    if (e.code === 'ENOENT') return null
    throw e
  }
  const rates = JSON.parse(text).document
  if (!rates) throw new Error('the price list has no "document"')
  return rates
}

/** Tokens per class, or null when the turn recorded none. Input includes both cache classes. */
function tokensOf(usage) {
  if (usage?.inputTokens === undefined && usage?.outputTokens === undefined) return null
  const { inputTokens = 0, cachedInputTokens = 0, cacheCreationTokens = 0, outputTokens = 0 } = usage
  return [Math.max(0, inputTokens - cachedInputTokens - cacheCreationTokens), cachedInputTokens, cacheCreationTokens, outputTokens]
}

/** The model a turn names. Some providers append the run's effort to the selected model: that is still the selection. */
const turnModel = (named, run) => named === `${run.model}-${run.effort}` ? run.model : named

const rateOf = (rates, provider, model) => rates?.[model] ?? rates?.[`${MAKERS[provider]}/${model}`]

/** Dollars, or null when the model, or a class that was used, has no rate. */
function price(tokens, rate) {
  if (!rate) return null
  let cost = 0
  for (const [i, [, field]] of CLASSES.entries()) {
    if (tokens[i] === 0) continue
    if (!Number.isFinite(rate[field])) return null
    cost += tokens[i] * rate[field]
  }
  return cost
}

/** One row per model and role. A chain of continuations is one run, in the row of its first part. */
function summarize(runs, rates) {
  const rows = new Map()
  const chains = new Map()
  const unpriced = new Set()
  for (const r of runs) {
    const named = [...new Set(r.usage.flatMap(u => u?.models ?? []).map(m => turnModel(m, r)))]
    const model = named.join(' + ') || r.model || 'unknown' // several models: no split is recorded, so no rate
    const key = JSON.stringify([model, r.role])
    if (!rows.has(key)) rows.set(key, { model, role: r.role, chains: [], retries: 0, ms: 0, open: false, tokens: null, cost: null })
    const row = rows.get(key)
    let chain = chains.get(r.root)
    if (!chain) {
      chain = { effort: r.effort, failed: false, usage: false, partial: false, unverified: false, priced: false, unpriced: false }
      chains.set(r.root, chain)
      row.chains.push(chain)
    }
    chain.failed ||= r.failed
    row.retries += r.retries
    row.ms += r.ms ?? 0
    row.open ||= r.ms === null
    const rate = rateOf(rates, r.provider, model)
    if (!rate) unpriced.add(model)

    const counted = r.usage.map(tokensOf)
    const known = counted.filter(t => t !== null)
    if (known.length && !VERIFIED.has(r.provider)) {
      chain.unverified = true
      continue
    }
    if (known.length < counted.length || !known.length || r.usage.some(u => u?.usageStatus !== 'complete')) chain.partial = true
    if (!known.length) continue
    chain.usage = true
    const tokens = CLASSES.map((_, i) => known.reduce((n, t) => n + t[i], 0))
    row.tokens = tokens.map((n, i) => n + (row.tokens?.[i] ?? 0))
    const cost = price(tokens, rate)
    if (cost === null) {
      unpriced.add(model)
      chain.unpriced = true
    } else {
      row.cost = (row.cost ?? 0) + cost
      chain.priced = true
    }
  }
  const order = role => ['reviewer', 'builder', 'opener'].indexOf(role) // any other role is -1, so last
  return {
    rows: [...rows.values()].sort((a, b) => a.model.localeCompare(b.model) || order(b.role) - order(a.role) || a.role.localeCompare(b.role)),
    unpriced: [...unpriced].sort(),
  }
}

const count = n => n.toLocaleString('en-US')
const plural = (n, word) => `${count(n)} ${word}${n === 1 ? '' : 's'}`
const cell = text => String(text).replace(/\s+/g, ' ').replaceAll('|', '\\|')

function time(row) {
  const min = Math.round(row.ms / 60_000)
  const text = min >= 60 ? `${count(Math.floor(min / 60))} h ${min % 60} min` : row.ms > 0 && min === 0 ? '<1 min' : `${min} min`
  return row.open ? `at least ${text}` : text
}

function money(row) {
  if (row.cost === null) return 'unknown'
  return row.cost > 0 && row.cost < 0.005 ? '<$0.01' : `$${row.cost.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

const covered = chains => chains.filter(c => c.priced && !c.unpriced && !c.unverified).length
const lowerBound = chains => chains.filter(c => c.usage && c.partial).length
const tokenCells = row => CLASSES.map((_, i) =>
  row.tokens ? count(row.tokens[i]) : row.chains.some(c => c.unverified) ? 'unverified' : 'unknown')

function render({ title, runs }, rates, from, to) {
  const { rows, unpriced } = summarize(runs, rates)
  const out = [
    '# Usage report', '',
    `- Range: ${from.slice(0, 10)} to ${to.slice(0, 10)} (runs started in the ${DAYS} days up to now, UTC)`,
    `- Scope: ${title === undefined ? 'all projects' : `project ${cell(title)}`}`, '',
  ]
  if (!rows.length) return [...out, 'No runs started in this range.'].join('\n')

  const table = [['Model', 'Role', 'Runs', 'Failed', 'Retries', 'Time', 'Effort', ...CLASSES.map(c => c[0]), 'Estimate', 'Notes']]
  table.push(table[0].map(() => '---'))
  for (const row of rows) {
    const { chains } = row
    const efforts = Object.entries(Object.groupBy(chains, c => c.effort)).map(([effort, c]) => `${effort} ${count(c.length)}`)
    const missing = chains.filter(c => !c.usage && !c.unverified).length
    const unverified = chains.filter(c => c.unverified).length
    const lower = lowerBound(chains)
    table.push([
      row.model, row.role, count(chains.length), count(chains.filter(c => c.failed).length), count(row.retries), time(row),
      efforts.join(', '), ...tokenCells(row),
      `${lower && row.cost !== null ? 'at least ' : ''}${money(row)}, ${count(covered(chains))} of ${plural(chains.length, 'run')}`,
      [
        lower && `lower bound: ${plural(lower, 'run')} with partial usage`,
        missing && `${plural(missing, 'run')} without usage`,
        unverified && `${plural(unverified, 'run')} with unverified usage, not counted`,
      ].filter(Boolean).join('; '),
    ])
  }
  out.push(...table.map(cells => `| ${cells.map(cell).join(' | ')} |`), '')

  const chains = rows.flatMap(r => r.chains)
  const sum = pick => rows.reduce((n, r) => n + pick(r), 0)
  const total = {
    chains,
    ms: sum(r => r.ms),
    open: rows.some(r => r.open),
    cost: rows.every(r => r.cost === null) ? null : sum(r => r.cost ?? 0),
    tokens: rows.every(r => !r.tokens) ? null : CLASSES.map((_, i) => sum(r => r.tokens?.[i] ?? 0)),
  }
  const n = covered(chains)
  const atLeast = total.cost !== null && (n < chains.length || lowerBound(chains)) ? 'at least ' : ''
  const totalTokens = tokenCells(total).map((t, i) => `${t} ${CLASSES[i][0].toLowerCase()}`).join(', ')
  out.push(
    `Total: ${plural(chains.length, 'run')}, ${atLeast}${money(total)}, covering ${count(n)} of ${plural(chains.length, 'run')}.`,
    `${count(chains.filter(c => c.failed).length)} failed, ${count(sum(r => r.retries))} retried, ${time(total)}. Tokens counted: ${totalTokens}.`, '',
    '- Costs are estimates at list API prices (base rates), not amounts billed.',
  )
  if (!rates) out.push('- T3 Code has no local price list yet, so no cost is estimated.')
  if (unpriced.length) out.push(`- Models with no rate in the local price list: ${unpriced.map(cell).join(', ')}.`)
  out.push("- `opener` is every top-level thread: the records don't say which command started it.")
  const native = runs.reduce((n, r) => n + r.native, 0)
  if (native) out.push(`- Not included: ${plural(native, 'subagent')} started by a provider's own tool, which T3 Code doesn't record as runs.`)
  return out.join('\n')
}

try {
  const userdata = join(process.env.T3_HOME ?? join(homedir(), '.t3'), 'userdata')
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      db: { type: 'string', default: join(userdata, 'statev2.sqlite') },
      rates: { type: 'string', default: join(userdata, 'usage-model-rates.json') },
    },
  })
  if (positionals.length > 1) throw new Error('pass one project: quote a title that has spaces')
  const now = Date.now()
  const from = new Date(now - DAYS * 86_400_000).toISOString()
  const to = new Date(now).toISOString()
  console.log(render(readT3(values.db, positionals[0], from, to), readRates(values.rates), from, to))
} catch (e) {
  console.error(`usage-report: ${e.message}`)
  process.exitCode = 1
}
