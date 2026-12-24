---
name: sf-usage
description: Report the last 30 days of agent runs from local records - runs, failures, retries, time, tokens and estimated cost by model and role, for every project or one. Use when the user runs /sf-usage in Claude Code or $sf-usage in Codex, or asks what their agents used or cost, or which model fails or retries most.
---

# Usage report

`/sf-usage [project]`: print the report in the conversation. Without a project
it covers all of them. It only reads local records: write no file, and change
nothing.

## What it shows

- The date range, always the 30 days up to now, and the scope.
- One row per model and role. The roles are `opener` (a thread the user or
  another tool opened at the top level), `builder` (a delegated implementation
  agent), `reviewer` (a delegated review agent), any other recorded role under
  its own name, and `unknown` when none was recorded.
- In each row: runs, failed runs (failed or interrupted), retries, time, the
  reasoning efforts, tokens split into uncached input, cached input, cache
  write and output, and the estimated cost.
- A retry continues an earlier run or is a later attempt at it. Its time and
  tokens count, but it isn't another run.
- A delegated agent's usage is in its own row only.

## What it can't know

- Every number comes from a record. Never estimate one from memory, and never
  fill a gap with zero: a missing value is `unknown`.
- Say how many runs have no usage. A row that adds up partial usage is a lower
  bound, and says so.
- Usage from a provider nobody has checked is `unverified`, and stays out of
  totals and cost.
- Cost is an estimate at list API prices, not an amount billed. Each row and
  the total say how many runs it covers, and a total that misses some reads
  "at least". Name the models that have no rate.

## What stays out

Show project titles, model ids, roles, counts and amounts only. Add no prompts,
messages, thread titles, task content or results, even to explain a number.

## In T3 Code

Needs Node 22.13 or later, and no packages. Run the script in this skill's
folder. For one project, add `--` and then its id or exact title, quoted so the
shell passes it as one literal argument, whatever characters it holds:

```bash
node <this skill's folder>/scripts/usage-report.mjs -- <quoted project>
```

Relay its whole output, notes included, then answer the user's question from it
if they asked one. If it exits with an error, report the message and stop: a
missing table or column means a T3 Code update changed its records, and the
script needs a fix. Don't query the records another way.

[references/t3-records.md](references/t3-records.md) says what the records
hold, how each provider's usage was checked, and what the report leaves out.

## Elsewhere

Use the harness's own local run records, if you can read them, and build the
same report by the rules above. Add up tokens with a command, not by hand, and
check first whether usage is per turn or a running total and whether input
includes cached tokens. Say which columns the records can't support. If there
are no records you can read, say so and stop.
