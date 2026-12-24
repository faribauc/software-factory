# T3 Code's usage records

What `scripts/usage-report.mjs` relies on, checked on one machine's records on
2026-12-23. The schema is internal to T3 Code and can change.

## Where things are

`statev2.sqlite` and `usage-model-rates.json` are in `userdata/` under
`$T3_HOME` (`~/.t3` by default). Tables start with
`orchestration_v2_projection_`, except `projection_projects`.

| Fact | Record |
| --- | --- |
| Start, model and effort of a run | `runs.payload_json`: `startedAt`, `modelSelection.model`, and in `modelSelection.options` the id `effort`, `reasoningEffort`, `thought_level` or `variant` |
| Continuation | `runs.payload_json`: `restartContinuationOfRunId` or `usageLimitContinuationOfRunId`. Every one seen kept its thread and model |
| Usage | `run_attempts`, then `provider_turns.payload_json`: `turnTokenUsage`. `tokenUsage` beside it is the context window's state |
| Top-level thread | `threads.payload_json`: no `lineage.parentThreadId` |
| Role | `turn_items` of type `dynamic_tool` whose `toolName` ends in `delegate_task`: `input.role`, and `childThreadId` in `output`, which is an object or JSON text |
| Rates | `document` in the price list: dollars per token, by model id |

- A run that never started, such as one cancelled in the queue, has no
  `startedAt` and isn't in the report.
- A continuation started in the range counts even when the run it continues
  started before it. It shows as one run with one retry, with only the time and
  tokens from inside the range.
- `inputTokens` includes `cachedInputTokens` and `cacheCreationTokens`, and
  `outputTokens` includes `reasoningTokens`, so the script subtracts the first
  two and never adds the last.
- An agent started through OpenCode's generic `execute` tool leaves no
  `delegate_task` item, so its role is `unknown`.

## How each provider records usage

Each turn's `turnTokenUsage` was compared with the provider's own local log of
the same session, where every model call is listed. A running total would match
the log's sum since the session began, not the turn's own calls.

| Provider | Per turn or running total | Input includes cached tokens | Checked against | Result |
| --- | --- | --- | --- | --- |
| `claudeAgent` | Per turn | Yes, and cache writes | Main-chain messages in the session transcript, within the turn's times | 455 of 466 turns equal in all three input classes. The other 11 were below the log |
| `codex` | Per turn | Yes. Cache writes were always 0 | Growth of the session log's cumulative count over the turn | 281 of 281 equal in input, cached and output, 170 of them later turns of a session |
| `opencode` | Per turn | Yes, and cache writes | Messages in its database, within the turn's times | 79 of 80 equal |
| `muse` | Per turn | Yes. Cache writes were always 0 | Model calls in the session log | 355 of 365 equal. The other 10 are in sessions with several turns, which the check couldn't split |
| `antigravity` | Per turn | Yes. Cache writes were always 0 | Calls in the session's database, with T3 Code's turns added up per session | 77 of 77 sessions equal, cached input in 76 |

Two more checks, on all the records: in each provider, consecutive turns of a
session often have less input than the turn before, which a running total never
does; and cached plus cache-write tokens never exceed input.

`muse` marks every turn `partial`, even when it equals the log, so its rows
always read as lower bounds.

A provider that isn't in this table is `unverified` in the report. To add one,
run the same comparison, add its row here and its name to `VERIFIED` in the
script.

## Subagents

- **Delegated agents** (`subagents.origin` is `app_owned`) have their own
  thread, runs and turns. The starting turn doesn't include them: it equals its
  own session's log, and many starting turns are smaller than their children's
  sum.
- **Native subagents** (`provider_native`), started by a provider's own tool,
  have a thread but no run, so the report leaves them out and says how many.
  - `claudeAgent`: 64 of 66 turns that used them equal the main chain alone,
    so they aren't in the turn's counts. `turnTokenUsage.otherUsage` holds
    everything outside the main chain, with no cache split, and on some turns
    many times the turn's own usage. It can't be priced, so it isn't counted.
  - `opencode` and `codex`: they have provider turns of their own, tied to no
    run. The starting turn equals its own session's log without them. Only one
    `codex` case was on record.
  - `muse` and `antigravity`: none on record, so this is unchecked.

## What the estimate leaves out

It uses each model's four base rates. Higher rates for long contexts, one-hour
cache writes and priority tiers, also in the price list, aren't applied, and
neither are batch discounts. A model id must match an entry exactly, so a
routed id often has none. Two cases are handled in the script:

- **Maker prefix.** The list has the models of `muse` only as `meta/<model id>`
  and those of `antigravity` only as `gemini/<model id>`. When there is no bare
  entry, the script tries that one prefix (`MAKERS`). The same model under any
  other prefix is a reseller's, sometimes at another price, and is never used.
- **Effort suffix.** `antigravity` turns name the model as
  `<selected model>-<effort>`. When that is exactly the run's selection and
  recorded effort, the run counts under the selected model. Any other
  difference stays as recorded, so a suffixed turn whose run recorded no effort
  keeps its own row, with no rate.
