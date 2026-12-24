// node --test skills/sf-usage/
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { after, test } from 'node:test'
import { fileURLToPath } from 'node:url'

const SCRIPT = fileURLToPath(new URL('usage-report.mjs', import.meta.url))
const NOW = Date.parse('2026-06-30T12:00Z')
const TEXT = 'SENTINEL-TASK-TEXT'
const dir = mkdtempSync(join(tmpdir(), 'sf-usage-'))
after(() => rmSync(dir, { recursive: true }))

const perMillion = (input, cacheRead, cacheWrite, output) => ({
  input_cost_per_token: input / 1e6,
  cache_read_input_token_cost: cacheRead / 1e6,
  ...cacheWrite && { cache_creation_input_token_cost: cacheWrite / 1e6 },
  output_cost_per_token: output / 1e6,
})
const RATES = join(dir, 'rates.json')
writeFileSync(RATES, JSON.stringify({ fetchedAtMs: NOW, document: {
  'model-a': perMillion(1, 0.1, 1.25, 5),
  'model-b': perMillion(2, 0.2, 0, 10),
  // Listed only under a prefix: the makers' own, and a reseller's.
  'meta/model-d': perMillion(3, 0.3, 0, 15),
  'gemini/model-d': perMillion(4, 0.4, 0, 20),
  'reseller/model-d': perMillion(9, 0.9, 0, 45),
  'reseller/model-e': perMillion(9, 0.9, 0, 45),
} }))

// Recorded the way T3 Code does: input includes both cache classes.
const usage = (uncached, cached, cacheWrite, output, status = 'complete') => ({
  usageScope: 'main_agent', usageStatus: status, hasSubagents: false,
  inputTokens: uncached + cached + cacheWrite, cachedInputTokens: cached, cacheCreationTokens: cacheWrite, outputTokens: output,
})

/** A database with T3 Code's tables, holding `threads`: { id, project, parent, role, runs: [{ id, ... }] }. */
function build(name, threads) {
  const path = join(dir, name)
  const db = new DatabaseSync(path)
  const T = 'orchestration_v2_projection_'
  db.exec(`
    create table projection_projects (project_id text primary key, title text, scripts_json text);
    create table ${T}threads (thread_id text primary key, project_id text, title text, payload_json text);
    create table ${T}runs (run_id text primary key, thread_id text, provider text, status text, completed_at text, payload_json text);
    create table ${T}run_attempts (attempt_id text primary key, run_id text, attempt_ordinal integer);
    create table ${T}provider_turns (provider_turn_id text primary key, run_attempt_id text, payload_json text);
    create table ${T}subagents (subagent_id text primary key, run_id text, child_thread_id text, origin text, payload_json text);
    create table ${T}turn_items (turn_item_id text primary key, thread_id text, type text, payload_json text);`)
  let serial = 0
  const add = (table, ...values) => db.prepare(`insert into ${table} values (${values.map(() => '?')})`)
    .run(...values.map(v => v !== null && typeof v === 'object' ? JSON.stringify(v) : v))
  for (const project of new Set(threads.map(t => t.project))) add('projection_projects', `id-${project}`, project, TEXT)
  for (const t of threads) {
    add(`${T}threads`, t.id, `id-${t.project}`, TEXT, { title: TEXT, lineage: { parentThreadId: t.parent ?? null } })
    add(`${T}turn_items`, `message-${t.id}`, t.id, 'user_message', { text: TEXT })
    if (t.role) {
      const output = { childThreadId: t.id, summary: TEXT }
      add(`${T}subagents`, `sub-${t.id}`, t.parentRun, t.id, 'app_owned', { prompt: TEXT, result: TEXT })
      add(`${T}turn_items`, `call-${t.id}`, t.parent, 'dynamic_tool', {
        toolName: 'mcp__t3-code__delegate_task', input: { role: t.role, task: TEXT, title: TEXT },
        output: t.textOutput ? JSON.stringify(output) : { content: TEXT, structuredContent: output },
      })
    }
    for (const r of t.runs) {
      const start = Date.parse(r.start ?? '2026-06-10T09:00:00.000Z')
      add(`${T}runs`, r.id, t.id, r.provider ?? 'claudeAgent', r.status ?? 'completed', new Date(start + r.min * 60_000).toISOString(), {
        startedAt: new Date(start).toISOString(), message: TEXT,
        modelSelection: { model: r.model, options: r.effort ? [{ id: 'effort', value: r.effort }] : [] },
        ...r.continues && { restartContinuationOfRunId: r.continues },
      })
      // One attempt per list of turns.
      for (const [i, turns] of (r.attempts ?? [r.turns]).entries()) {
        add(`${T}run_attempts`, `${r.id}-${i + 1}`, r.id, i + 1)
        for (const turn of turns) add(`${T}provider_turns`, `turn-${serial++}`, `${r.id}-${i + 1}`, { text: TEXT, ...turn && { turnTokenUsage: turn } })
      }
    }
  }
  db.close()
  return path
}

const FIXTURE = build('fixture.sqlite', [
  { id: 'a', project: 'alpha', runs: [{ id: 'run-a', model: 'model-a', effort: 'high', min: 10, turns: [
    { ...usage(1_000_000, 0, 400_000, 200_000), models: ['model-a'] }, usage(500_000, 1_000_000, 0, 300_000)] }] },
  { id: 'b', project: 'alpha', parent: 'a', parentRun: 'run-a', role: 'review', runs: [
    { id: 'run-b', model: 'model-b', provider: 'codex', min: 3, turns: [usage(400_000, 600_000, 0, 100_000)] }] },
  { id: 'c', project: 'alpha', parent: 'a', parentRun: 'run-a', role: 'implementation', textOutput: true, runs: [
    { id: 'run-c1', model: 'model-a', status: 'failed', min: 2, turns: [usage(200_000, 0, 0, 20_000)] },
    { id: 'run-c2', model: 'model-a', min: 6, start: '2026-06-10T10:00:00.000Z', continues: 'run-c1', turns: [usage(300_000, 100_000, 0, 80_000)] }] },
  { id: 'd', project: 'alpha', parent: 'a', parentRun: 'run-a', role: 'review', runs: [{ id: 'run-d', model: 'model-b', min: 1, turns: [null] }] },
  { id: 'e', project: 'alpha', runs: [{ id: 'run-e', model: 'model-c', min: 5, turns: [usage(100_000, 0, 0, 10_000)] }] },
  { id: 'f', project: 'alpha', runs: [{ id: 'run-f', model: 'model-a', provider: 'not-a-provider', min: 5, turns: [usage(7_000_000, 0, 0, 0)] }] },
  { id: 'g', project: 'alpha', runs: [{ id: 'run-g', model: 'model-a', min: 5, start: '2026-05-20T09:00:00.000Z', turns: [usage(50_000_000, 0, 0, 0)] }] },
  { id: 'h', project: 'beta', runs: [{ id: 'run-h', model: 'model-a', min: 20, turns: [usage(9_000_000, 0, 0, 0)] }] },
])

/** Runs the real command, with its clock at NOW. */
function report(db, ...args) {
  const clock = `data:text/javascript,Date.now=()=>${NOW}`
  const { status, stdout, stderr } = spawnSync(process.execPath, ['--import', clock, SCRIPT, '--db', db, '--rates', RATES, ...args], { encoding: 'utf8' })
  const table = stdout.split('\n').filter(l => l.startsWith('|')).map(l => l.slice(2, -2).split(' | ').map(c => c.trim()))
  return { status, stdout, stderr, rows: table.slice(2) }
}
const sha256 = path => createHash('sha256').update(readFileSync(path)).digest('hex')

const UNVERIFIED = '1 run with unverified usage, not counted'
const ALPHA = [
  ['model-a', 'opener', '2', '0', '0', '15 min', 'high 1, unknown 1', '1,500,000', '1,000,000', '400,000', '500,000', '$4.60, 1 of 2 runs', UNVERIFIED],
  ['model-a', 'builder', '1', '1', '1', '8 min', 'unknown 1', '500,000', '100,000', '0', '100,000', '$1.01, 1 of 1 run', ''],
  ['model-b', 'reviewer', '2', '0', '0', '4 min', 'unknown 2', '400,000', '600,000', '0', '100,000', '$1.92, 1 of 2 runs', '1 run without usage'],
  ['model-c', 'opener', '1', '0', '0', '5 min', 'unknown 1', '100,000', '0', '0', '10,000', 'unknown, 0 of 1 run', ''],
]

test('one project: rows, totals, unknowns and privacy, without writing', () => {
  const before = sha256(FIXTURE)
  const { status, stdout, rows } = report(FIXTURE, 'alpha')
  assert.equal(status, 0)
  assert.match(stdout, /Range: 2026-05-31 to 2026-06-30 /)
  assert.match(stdout, /Scope: project alpha\n/)
  assert.deepEqual(rows, ALPHA)
  assert.match(stdout, /^Total: 6 runs, at least \$7\.53, covering 3 of 6 runs\.$/m)
  assert.match(stdout, /no rate in the local price list: model-c\.$/m)
  assert.doesNotMatch(stdout, /\$0\.00|50,000,000|7,000,000/)
  assert.ok(!stdout.includes(TEXT))
  assert.equal(sha256(FIXTURE), before)
  assert.equal(report(FIXTURE, 'id-alpha').stdout, stdout)
})

test('all projects', () => {
  const { status, stdout, rows } = report(FIXTURE)
  assert.equal(status, 0)
  assert.match(stdout, /Range: 2026-05-31 to 2026-06-30 /)
  assert.match(stdout, /Scope: all projects\n/)
  assert.deepEqual(rows, [
    ['model-a', 'opener', '3', '0', '0', '35 min', 'high 1, unknown 2', '10,500,000', '1,000,000', '400,000', '500,000', '$13.60, 2 of 3 runs', UNVERIFIED],
    ...ALPHA.slice(1),
  ])
  assert.match(stdout, /^Total: 7 runs, at least \$16\.53, covering 4 of 7 runs\.$/m)
  assert.match(stdout, /no rate in the local price list: model-c\.$/m)
  assert.doesNotMatch(stdout, /\$0\.00|50,000,000|7,000,000/)
  assert.ok(!stdout.includes(TEXT))
})

test('partial usage is a lower bound, and a later attempt is a retry', () => {
  const db = build('partial.sqlite', [{ id: 'p', project: 'alpha', runs: [{ id: 'run-p', model: 'model-a', min: 1,
    attempts: [[usage(1_000_000, 0, 0, 0, 'partial')], [usage(1_000_000, 0, 0, 0)]] }] }])
  const { stdout, rows } = report(db)
  assert.deepEqual(rows, [['model-a', 'opener', '1', '0', '1', '1 min', 'unknown 1', '2,000,000', '0', '0', '0',
    'at least $2.00, 1 of 1 run', 'lower bound: 1 run with partial usage']])
  assert.match(stdout, /^Total: 1 run, at least \$2\.00, covering 1 of 1 run\.$/m)
})

test('a run with no known usage shows unknown, never zero', () => {
  const db = build('unknown.sqlite', [
    { id: 'u', project: 'alpha', runs: [{ id: 'run-u', model: 'model-a', min: 1, turns: [{ usageScope: 'main_agent', usageStatus: 'unavailable' }] }] },
    { id: 'v', project: 'alpha', runs: [{ id: 'run-v', model: 'model-b', provider: 'not-a-provider', min: 1, turns: [usage(1, 1, 1, 1)] }] }])
  const { stdout, rows } = report(db)
  assert.deepEqual(rows.map(r => r.slice(7, 12)), [
    ['unknown', 'unknown', 'unknown', 'unknown', 'unknown, 0 of 1 run'],
    ['unverified', 'unverified', 'unverified', 'unverified', 'unknown, 0 of 1 run']])
  assert.match(stdout, /^Total: 2 runs, unknown, covering 0 of 2 runs\.$/m)
})

test('zero tokens on a model with no rate are not priced', () => {
  const { rows } = report(build('zero.sqlite', [{ id: 'z', project: 'alpha', runs: [{ id: 'run-z', model: 'model-c', min: 1, turns: [usage(0, 0, 0, 0)] }] }]))
  assert.equal(rows[0][11], 'unknown, 0 of 1 run')
})

test("a model with no bare rate is priced under its provider's maker prefix only", () => {
  const run = (id, provider, model) => ({ id, project: 'alpha', runs: [{ id: `run-${id}`, provider, model, min: 1, turns: [usage(1_000_000, 0, 0, 0)] }] })
  const estimates = (name, ...threads) => report(build(name, threads))
  assert.equal(estimates('muse.sqlite', run('m', 'muse', 'model-d')).rows[0][11], '$3.00, 1 of 1 run')
  assert.equal(estimates('antigravity.sqlite', run('g', 'antigravity', 'model-d')).rows[0][11], '$4.00, 1 of 1 run')
  const { stdout, rows } = estimates('reseller.sqlite', run('r', 'muse', 'model-e'), run('o', 'opencode', 'model-d'))
  assert.deepEqual(rows.map(r => [r[0], r[11]]), [['model-d', 'unknown, 0 of 1 run'], ['model-e', 'unknown, 0 of 1 run']])
  assert.match(stdout, /no rate in the local price list: model-d, model-e\.$/m)
})

test("a turn's model with the run's effort appended is the selected model, and no other suffix is", () => {
  const thread = (id, effort, named) => ({ id, project: 'alpha', runs: [{ id: `run-${id}`, provider: 'antigravity', model: 'model-d', effort, min: 1,
    turns: [{ ...usage(1_000_000, 0, 0, 0), ...named && { models: [named] } }] }] })
  const { rows } = report(build('suffix.sqlite', [
    thread('s1', 'high', 'model-d-high'), thread('s2', 'high'), thread('s3', 'high', 'model-d-low'), thread('s4', undefined, 'model-d-high')]))
  assert.deepEqual(rows.map(r => [r[0], r[2], r[11]]), [
    ['model-d', '2', '$8.00, 2 of 2 runs'],
    ['model-d-high', '1', 'unknown, 0 of 1 run'],
    ['model-d-low', '1', 'unknown, 0 of 1 run']])
})

test('a project that matches nothing fails, and its text never runs as SQL', () => {
  const before = sha256(FIXTURE)
  for (const project of ['gamma', '--gamma', "alpha'; drop table projection_projects; --"]) {
    const { status, stdout, stderr } = report(FIXTURE, '--', project)
    assert.notEqual(status, 0)
    assert.equal(stdout, '')
    assert.match(stderr, /no project has that id or exact title/)
  }
  assert.equal(sha256(FIXTURE), before)
})

test('a changed schema fails and names what is missing', () => {
  const empty = join(dir, 'empty.sqlite')
  writeFileSync(empty, '')
  const none = report(empty)
  assert.notEqual(none.status, 0)
  assert.equal(none.stdout, '')
  assert.match(none.stderr, /no such table: \w+/)

  const path = build('renamed.sqlite', [])
  const db = new DatabaseSync(path)
  db.exec('alter table orchestration_v2_projection_runs rename column completed_at to finished_at')
  db.close()
  const renamed = report(path)
  assert.notEqual(renamed.status, 0)
  assert.match(renamed.stderr, /no such column: r\.completed_at/)
})
