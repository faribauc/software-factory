---
name: sf-council
description: Validate a change with a council of at least three models, from families other than the builder's where it can, reviewing in parallel in bounded rounds. Use when the user says "council", asks for a review, validation or second opinion on a change, or when the sf-ship skill reaches its review step.
---

# Council

Independent reviewers from different model families catch what one model
misses about its own work. The council reviews; you decide. Keep the change
small while you answer it.

## 1. Before convening

1. **Finish known work first.** Address open PR comments and fix what you
   already know is broken. Don't spend a review on known problems.
2. **Run the gate.** Run the repo's checks (lint, types, tests, build, from
   `AGENTS.md` or CI). If they fail, fix that first. No reviewer looks at a
   failing build.
3. **Pin the change.** `git fetch origin`, then take the base as
   `git merge-base HEAD origin/<default-branch>`. Use the same diff command in
   every round. Write the intent and what's out of scope in two sentences.
4. **Look at UI changes yourself.** For a `ui` surface, run the app and check
   the changed pages in the browser at desktop and phone width (T3's preview
   in T3 Code). A mobile app is checked on a simulator in T3's Device panel,
   and a desktop app in its own window, as the product's `AGENTS.md` says.
   Record what you saw, with screenshots where you can, and give
   it to the members. They may not have a browser.

## 2. Seat the council

One seat for each model family the harness can reach, in this order: GPT
(OpenAI), Muse (Meta), Claude (Anthropic), Gemini (Google), Grok (xAI), then
open-weight models as one family (DeepSeek, Qwen, Kimi and the like). Every
seat runs at high reasoning effort, and the council has at least three.

- **Leave out the builder's family.** A model family reviewing its own work
  is not independent, so each family whose model built part of the change
  gets no seat, whichever of its models built it, except as the last resort
  below.
- **No frontier models.** A frontier model is one of a family's flagship
  class: the models its maker presents as its most capable. They cost the
  most and dig deepest, which a review rarely needs. No seat takes one, at
  any point: not the first pick, not a stronger model after a round, not a
  seat added under **Missing families**, not the model a stuck member moves
  to. When you can't tell whether a model is frontier, treat it as frontier.
- **Size the model to the review.** Before round 1, list what each provider
  offers (`orchestrator_capabilities` in T3 Code) and pick, in each family,
  the smallest model that can review this change well. Reviewing is easier
  than building: the members check work that exists, they don't write it. A
  small, self-contained change can go to a family's smallest model; logic
  that is subtle or spread across many files needs a stronger one. Judge from
  the diff and the code it touches. If a round shows a member missed what the
  change needed, give that seat a stronger model next round. When the seat
  already has its family's strongest model that isn't frontier, it keeps it,
  and the report says so. Name the models you picked in the report.
- **Lead lenses.** The change needs correctness and scope, then security when
  it touches anything the security lens below covers, then ux and ui when it
  touches `ui`. Deal those lenses to the seats in seating order, starting
  again from the first lens when there are more seats than lenses. Every seat
  still reviews correctness and scope; the lead lens is where it goes deepest,
  not the only thing it reports.
- **Missing families.** When a family is unavailable, or offers only frontier
  models, leave its seat out and say so in the report. Only when that leaves
  fewer than three seats, add seats one at a time until there are three: first
  a second model from each seated family, in seating order and at most one per
  family, then other models from a builder's family. Never seat the same
  model twice, or a model that built the change. If three still can't be seated, run
  with the members you have; if none can be seated, stop and tell the user.
  Name each added seat and any shortfall in the report.
- **The user's model table.** When `~/.config/software-factory/models.md`
  exists, follow [the model table rules](references/model-table.md) for every
  pick and effort in this step, a stuck member's new model included, and for
  what to report.
- **The user's choice wins.** If the user named members, use exactly those,
  frontier or not. If one is unavailable, say so and don't replace it
  silently.

To start them:

- **In T3 Code:** start one `delegate_task` per member in the same turn:
  `role: "review"`, `mode: "wait"` with `timeoutMs: 15000`, a new
  `clientRequestId` each round. Set effort to high in `target.options`, under
  the option name `orchestrator_capabilities` lists for that provider
  (`effort`, `reasoningEffort`, `thought_level` and the like). Provider
  defaults range from low to max. Keep each `taskId` and `childThreadId`.
  Don't edit the reviewed files while the members run.
- **Elsewhere:** use the harness's subagents and report which families you
  couldn't reach.

**Watch the members.** A provider that reaches its usage limit can fail a
member with a rate or quota error. It can also just hold the member until the
limit resets, hours later, before it starts or in the middle of its review,
with no failure and no completion notice. So don't end your turn to wait for
notices: until every member has reported, check each one still out about
once a minute. A member is stuck when it:

- hasn't started 15 seconds after it was asked to, or was stopped before it
  started;
- shows a rate, quota or usage-limit error or notice;
- shows nothing new for ten minutes.

Move a stuck member to a model on a provider that isn't at its limit, as
[stuck-member.md](references/stuck-member.md) says. Don't wait for it, and
don't retry it on the same provider.

- **In T3 Code:** a `delegate_task` reply still at `status: "starting"` is a
  member that hasn't started. Then call `t3_thread_wait` on the
  `childThreadId` of a member still out, with `timeoutMs: 45000`. After each
  wait, call `t3_thread_read` on every member still out (`view: "activity"`,
  `limit: 3`) and check its run's status, its last items and their
  `updatedAt`. T3's replies say not to wait on a child or poll it;
  for council members, do, because a held member never completes. Take a
  review from wherever it arrives: the start reply, a completion notice or
  `task_status`.
- **Elsewhere:** read each subagent's state the way the harness allows.

## 3. The brief

Members start with no history, so the brief carries everything:

```text
Review only. Do not edit files, commit, push, comment on GitHub, or start other agents.
Repo: <absolute path>. Base: <sha>. Diff: git diff <base> [-- <paths>]; read untracked files from git status --short.
Intent: <two sentences>. Out of scope: <list>. Checks run: <commands and results>.
Spec: <issue URL; with no issue, the goal, acceptance criteria and Definition of done; or "none">. DoD changes the user approved through the question tool: <list, or "none">. Visual check: <notes or screenshot paths, or "no UI change">.

Read the surrounding code, not just the diff. Look for bugs, broken callers, and
mismatches with the intent, the spec's acceptance criteria and its Definition
of done, including each item's tests and test data. Flag any omission, weakening
or change of the Definition of done that the user didn't approve through the
question tool. Hold the change to its intent: flag code, tests, options or guards
the intent doesn't need.
<lens checklists for this change's surfaces, from below>
You lead on <this seat's lens>: go deepest there, and still report anything else you find.

Severity: blocker = the intended case is wrong. should = a real bug callers will
hit, within the intent. nit = everything else (other paths, rare cases, small
costs, style).
Approve only at a score of 9 or higher. Below 9, your findings must say what
keeps it there.
Reply in this format:
SCORE: <0-10>
VERDICT: APPROVE or CHANGES
<id> [blocker|should|nit] <file>:<line> <the problem>. Fix: <the smallest fix>
```

Give each member a letter in seating order and stable ids (`A1`, `B1`, `C1`,
`D1`) so later rounds can refer to them.

### Lenses

Every member gets **correctness and scope**, plus the lenses the change's
surfaces call for (the spec header has them; otherwise judge from the diff).
Each seat's brief also names the lens it leads, from **Lead lenses** in step 2:

- **security**: who can call each new or changed path, and whether they own
  what they touch; input reaching SQL, shells, file paths, templates or HTML
  unescaped; data leaking into responses, logs or URLs; webhook signatures and
  anything that grants access or money; abuse without a rate limit; secrets in
  the diff; new dependencies and whether they're needed.
- **ux**: the flow does what the spec promises with no dead ends; loading,
  empty and error states say something useful; each kind of user gets a
  sensible path; the copy is short and plain; real buttons and links, labels,
  focus order, keyboard use, alt text; it works at phone width.
- **ui**: it matches the surrounding colours, type scale, spacing and
  components; it uses the existing styling system instead of one-off CSS or
  hard-coded values; nothing overflows on a phone; text contrast is readable.

## 4. Answer the findings

Check every finding against the code yourself, and re-grade its severity:
another path, a rare case or a small cost is a nit, whatever it was labelled.

- **Agree:** make the smallest fix. Prefer deleting or narrowing code to adding
  a guard, option or helper.
- **Disagree:** say why, with evidence: file and line, a test, command output.
- **Nit or out of scope:** decline in one line and list it as a follow-up.

Never agree to a fix that alters, weakens or drops a Definition of done item
unless the user explicitly approves that change through the question tool
(`sf-spec`, step 5). When a finding conflicts with the Definition of done, stop
and ask the user with the question tool.

Keep a ledger: id, member, severity, and outcome (`fixed`, `disputed`,
`declined`). Rerun the checks after fixing, and compare
`git diff --shortstat <base>` with the last round. If the review grew the
change, cut it back before the next round. Don't agree just to end the loop.

## 5. Rounds

- **Budget:** three rounds. Up to five when a blocker or should on security,
  auth, data loss or concurrency is still open with evidence, or when the user
  asks.
- **Next round** only when a blocker or should is open, a member scored below 9,
  or the change's own diff changed since the members last reviewed it (a clean
  rebase doesn't count), apart from the nit fixes below. Send a fresh brief to
  every member, plus the ledger and what changed since their last round, and ask
  them to mark each of their earlier ids `resolved` or `still open: <why>`.
- **Stop early** when a round brings only nits and every member scored 9 or
  higher. Nits are declined by default (step 4), but one you choose to fix needs
  no new round if the member who raised it graded it a nit, you fixed it as the
  finding described, and the checks pass afterwards. List each such fix in the
  report. Any other change takes a new round.
- **Done:** every member approved the same diff with a score of 9 or higher,
  the current diff differs from it only by such nit fixes, and no blocker or
  should is open. A member who gave no score hasn't approved.
- **Stuck:** a finding is still disputed after two exchanges, or the budget runs
  out. Running out of budget is not approval. Put both sides in two or three lines
  each and let the user decide.

## 6. Report

Lead with the outcome: approved, or stuck and why. Then rounds, members with
their model, family and lead lens (and any family left out, seat added or
member moved to another model), scores per round, what changed because of the
council, the diff size before and after, and the declined findings with
reasons.

If a PR exists, put the table in its description (edit it; don't comment),
just above the model credit line:

```markdown
## Council

| Member | Round 1 | Round 2 |
| --- | --- | --- |
| <model> | 7/10 | 9/10 |
```

Write `no score` when a member gave none. Never invent one. A member that
moved names its models in order, as `<first> → <second>`. If you applied nit
fixes after the approval (**Stop early**), add one line under the table naming
them, since no member saw that head, and keep it with the table when the PR is
filed.
