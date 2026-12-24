---
name: sf-build
description: Take a change from request or issue to a reviewed pull request that is ready for the user to merge, end to end, without the user watching. Use only when the user runs /sf-build in Claude Code or $sf-build in Codex. Never merges.
---

# Build

Read the `sf-ship` skill (`../sf-ship/SKILL.md`, next to this one) and follow its
workflow in **build** mode: everything up to a ready pull request, then stop.
Never merge, enable auto-merge, join a merge queue, or push to the default
branch, even if the merge gate passes. The user merges.

In T3 Code: optionally, a repository can be set up so that adding the `factory`
label to an issue starts this command. It needs T3 Code and is off until someone
sets it up: see
[`references/label-trigger-setup.md`](references/label-trigger-setup.md). When
the prompt says the label trigger started the run, make the checks in
[`references/label-trigger.md`](references/label-trigger.md) before step 1 of
`sf-ship`, and stop if one fails.
