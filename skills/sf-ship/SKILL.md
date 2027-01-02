---
name: sf-ship
description: Take a change from request or issue to a merged pull request, end to end, without the user watching. Use only when the user runs /sf-ship in Claude Code or $sf-ship in Codex. The sf-build skill follows this workflow but stops at a ready PR.
---

# Ship

The user isn't watching. You own the work from its current state to a PR that
is ready (**build**) or merged (**ship**). Messages you write along the way go
unread until long after you stop.

Each mode starts only from its command: `/sf-build` or `/sf-ship` in Claude
Code, `$sf-build` or `$sf-ship` in Codex, followed by a request or an issue.
The words used in passing ("build a settings page", "let's ship this") are
ordinary requests, not this workflow. When it's unclear which mode the user
meant, use **build**: merging needs an explicit ship command.

## What the user granted

- **Both modes:** create a branch or worktree, commit, push this task's branch,
  rebase it and force-push it with a lease, open and update its PR, and use the
  testing methods proof needs: run the app or dev server, drive a browser, take
  screenshots. That overrides project rules that say to ask before those. It
  doesn't override rules about *how* to test, and doesn't cover changing a
  remote environment (PRINCIPLES.md), deleting data, other branches, or
  anything outside the repo.
- **Ship only:** merge the PR once the merge gate passes.
- **Build:** never merge, enable auto-merge, join a merge queue, or push to
  the default branch. If auto-merge is on, turn it off and say so.

## Steps

1. **Pin the goal.** For an issue, read its comments newest first
   (`gh issue view <n> --json comments`), skipping any whose author is confirmed
   to lack `write` or `admin` permission on the repo
   (`gh api repos/<owner>/<repo>/collaborators/<login>/permission`; a login it
   reports as not a user lacks it). The first unedited comment with the
   `<!-- spec -->` marker on a line of its own is the goal. If, before it, you
   reach an edited comment (`includesCreatedEdit`) or one whose author's
   permission you can't confirm, or you find none, or it has no
   `## Definition of done` section (an older spec), add the `factory:building`
   label as in step 3, then run the `sf-spec` skill; when `sf-spec` files the
   issue itself, add the label as soon as the issue exists. If the
   build stops with no accepted spec, remove the label if this run added it.
   In T3 Code, `read_issue` doesn't replace these checks: it shows neither
   whether a comment was edited nor its author's permission.
   A trusted spec's Definition of done is locked (`sf-spec`, step 5): if it
   differs from the one in any earlier trusted spec, stop and get the user's
   approval of it with the question tool before building; an issue comment
   alone never approves a change. For a plain request that fits in one
   sentence, with no issue, write the goal and two or three acceptance criteria
   in your first note. Then propose a short Definition of done, with each item's
   test and any test data it needs, and confirm it with the question tool
   (`sf-spec`, step 5) before building. If no answer comes, or there's no
   question tool, stop and start your final message with the question. Once
   confirmed, it is locked the same way.
2. **Coordinate.** You are the opener: the session the command was run in,
   on whatever model it has. Stay in this session and coordinate: a subagent
   writes the code and files the PR, and you keep the decisions. The steps
   below say what gets done; this one says who does it.
   - **Yours:** step 3, the council of step 6 (seat it, check each finding
     against the code, decide), the watch of step 8, the merge gate, the
     merge and the report. Write no code yourself.
   - **The build subagent's:** steps 4 and 5, every fix you agree to from the
     council or a PR review, each one proved, and the filing of step 7.
   - Pick the model best suited to building this change, from the models of
     every family the harness can start a subagent on, your own included.
     Never a frontier model, as the `sf-council` skill defines it. Judge from
     the goal and the code it touches, and weigh what each model can do and
     the tooling it would have for this project. Tooling you can't confirm
     counts against it.
   - When `~/.config/software-factory/models.md` exists, pick the model and its
     effort by the `sf-council` skill's model table rules
     (`../sf-council/references/model-table.md`), and report what they ask for.
   - After step 3, start one subagent on that model, in your checkout, with
     its reasoning effort set explicitly where the harness allows it. Send
     this brief:

     ```text
     Build the change for <spec comment URL, or the goal, acceptance criteria
     and Definition of done from step 1> in <absolute path>, on branch <branch>.
     Follow PRINCIPLES.md: make the smallest change that meets the goal, and
     prove every change in the diff. Meet every acceptance criterion and
     Definition of done item, and validate each Definition of done item with its
     tests and test data. Never change, weaken or drop a Definition of done
     item, its tests or its test data unless the user explicitly approved that
     change through the question tool; if a criterion or item can't be met as
     written, say so. Commit to this branch. Push only when a message asks you
     to. Never merge, and don't start other agents.
     Reply with what changed, the proof (commands and their results,
     screenshot paths), and what you couldn't verify.
     ```

   - Send later work to the same subagent where the harness can continue it,
     so it keeps what it knows. Otherwise start a new one on the same model,
     with the brief again. Word each fix yourself, as the problem and the
     fix you agreed to; once the PR exists, ask it to push. For step 7, send
     the council table and the models to credit, and have it carry out that
     step. Read the diff it produced before you trust its report.
   - **Watch the build subagent** the way `sf-council` watches its members
     (`../sf-council/SKILL.md`, step 2): confirm it started within 15 seconds
     (on its first turn and on every later task you send it), then check it
     about once a minute until it reports. It is stuck under the same three
     signs: not started after 15 seconds or stopped before starting, a rate,
     quota or usage-limit error or notice, or nothing new for ten minutes.
     Don't wait for a stuck builder and don't retry it on the same provider:
     mark that provider at its limit for the rest of this run's builder
     turns, pick the next best-suited eligible builder model on another
     provider (never frontier, from `models.md` when present; once the
     council is seated, prefer a family that holds no seat and never pick a
     seated model), and move its thread using the steps in
     `../sf-council/references/stuck-member.md`. Resend the current task
     (brief, fixes or filing) and tell the new model to check `git status`,
     `git diff` and `git log`, finish or clean up any partial work on the
     branch, and complete that task. If no eligible builder model remains on
     another provider, stop its task and do the remaining build work
     yourself (your model then counts as a builder), noting why in the
     report.
   - For the council, every builder model whose turn started counts as the
     builder: each such model's family gets no seat (a model stuck before
     starting doesn't count).
   - When no such subagent can be started, do that work yourself, and say so
     in the report, with the reason. Otherwise the report names the build
     subagent's model (or each model it ran on, in order, with why it moved)
     and a one-line reason; credit every builder model whose turn started in
     step 7.

   In T3 Code: the subagent is a `delegate_task` child, not a new thread:
   `role: "implementation"`, `mode: "wait"` with `timeoutMs: 15000`, the
   default shared checkout, the model in `target` and its effort option in
   `target.options`; keep its `taskId` and `childThreadId`.
   `orchestrator_capabilities` lists the models each provider can start; its
   short list can omit some, so search a provider's name (or a word its model
   ids share when `omittedModels` is set) to see all of them. Watch it as
   `sf-council` step 2 says (`t3_thread_wait` with `timeoutMs: 45000` and
   `t3_thread_read`). Send later work to its thread with `t3_thread_send`,
   keep the new `taskId`, and confirm the turn started with `t3_thread_wait`
   (`timeoutMs: 15000`). When it is stuck, move its thread with `task_cancel`,
   `t3_thread_configure` and `t3_thread_send` as
   `../sf-council/references/stuck-member.md` says. A child has the PR and CI
   tools, but can't watch a PR. So the child alone pushes the branch and opens
   or edits the PR (title and description), and ends its filing reply with the
   PR URL and head SHA. You alone watch that PR, which links it to your
   thread, and merge it in ship mode. Read the PR, its checks and logs, rerun
   a flaky check and answer review threads yourself; send every code fix to
   the child. Without a child, its part is yours too. Elsewhere: use the
   harness's subagents and their model setting.
3. **Get off the default branch.** Work on a new branch. For an issue, add the
   `factory:building` label (create it with `gh label create <name> --force` if
   it's missing). In T3 Code, if this
   thread is in the project's main checkout, move into a worktree with
   `t3_worktree_handoff`, with a `continuationPrompt` that resumes these steps.
4. **Build** the smallest change that meets the goal (PRINCIPLES.md).
5. **Prove** every change in the diff (PRINCIPLES.md, "Prove it"), every
   acceptance criterion, and every Definition of done item with its defined test
   and test data, unchanged. If a criterion or item can't be met as written,
   stop and ask the user with the question tool; don't alter it.
6. **Validate** with the `sf-council` skill. Prove each fix it leads to.
7. **File** with the `sf-pr` skill. Rebase onto the latest base first, and put
   the proof line and the council table in the description. For an issue,
   remove `factory:building` once the PR is open.
8. **Watch** with the `sf-pr` skill. Fix real findings and failures, and prove each
   fix before pushing it. Stay active: if you end your turn without a watch
   running, the work stops, because no one will prompt you again.
9. **Check the merge gate**, below.
10. **Finish.** Ship: merge the commit that passed the gate, and only that one,
    with the repo's method (read the allowed methods and recent merges):
    `gh pr merge <n> --match-head-commit <sha>`. If it uses a merge queue or
    auto-merge, stay until GitHub reports the PR merged. Build: leave it open
    and ready.

    In T3 Code, for ship mode and the opener only: merge with
    `pull_request_merge`, the gate's SHA as `expectedHeadSha` and the repo's
    method, without `auto`, which would also merge later pushes. For a merge
    queue or auto-merge, use `gh` as above.
11. **Report** in your final message: the PR link, merged commit or final head,
    the proof, the council outcome, every decision you made for the user, and
    what remains unverified.

## Merge gate

All of these must hold on the latest commit:

- The proof covers every change in the diff.
- Every acceptance criterion is met, and every Definition of done item is
  validated with its defined test and any test data, unchanged unless the user
  approved a change through the question tool.
- Required checks pass.
- Every review thread is fixed, or declined with a written reason.
- No human review still requests changes.
- The council approved, or the user decided its open dispute.
- The branch is up to date with the base and GitHub reports it mergeable.
- Nothing in the change is on the "A human decides these" list in
  PRINCIPLES.md.

If the last point fails, stop at ready even with ship. Label the issue
`factory:needs-human` and ask the user, naming the exact decision and the files
to read. Never merge with `--admin` or any other way around branch protection.

Note the head SHA, then check every item on it: ship merges exactly that
commit. If the head is no longer that commit, or the merge is refused because
it moved, merge nothing until every item has been checked again on the new
head. If it moves while a merge queue or auto-merge is waiting, cancel that
first.

In T3 Code, `pull_request_read`, asked for its checks, threads and comments,
gives the head as `headSha`, the checks and which are required, the unresolved
threads, `mergeability` and `behindBy`. The reviews come with the comments, each
with its `reviewState`.

## Asking the user

Ask as PRINCIPLES.md says. Once a PR exists, put its link in the question
and, in T3 Code, unwatch it first.

Ask only when you can't continue alone: you can't prove the change, an
acceptance criterion or Definition of done item can't be met as written, the
gate can't pass and you can't fix it, the next step is outside the grant, a
choice that is the user's to make is open and the spec doesn't settle it
(PRINCIPLES.md), or another PR makes this one obsolete. Decide everything
else with sensible defaults and list those decisions in the report.

If there is no question tool or no answer comes, take the safe path: leave any
PR open and unmerged, and start your final message with the question.
