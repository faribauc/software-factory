# Model table

The user can record, once per machine, which models may build and review and
at what effort. `sf-ship` (its build subagent) and `sf-council` (its seats)
then make every automatic pick from that table: first picks, stronger models
after a round, added seats and a stuck builder's or member's new model.

## The file

`~/.config/software-factory/models.md`, optional, holds one Markdown table with
one row per model. [models-template.md](models-template.md) is the empty one.
If the file is missing or its table has no rows, there is no table: ignore this
page, pick as the skill says, and report nothing about a table. A table whose
rows all get skipped still counts as a table. Never write to the file, and
never copy its contents into a repository.

```markdown
| Model ID | Family | Tier | Builder effort | Reviewer effort |
| --- | --- | --- | --- | --- |
| <model-id> | <family> | <tier> | <effort, or -> | <effort, or -> |
```

- **Model ID:** the exact name the harness starts the model by. Match it
  exactly: a similar name is another model.
- **Family:** a name from the seating order in `sf-council`, step 2, with
  `open-weight` for its last one. Any other family seats after those, in table
  order.
- **Tier:** `frontier`, `strong`, `standard` or `light`, strongest first.
- **Builder effort** and **Reviewer effort:** the effort the model runs at in
  that role. `-` means it isn't eligible for the role.

## Which rows count

Check each row against the models and efforts the harness offers:

- **Unavailable:** the harness can't start that ID. Skip the row.
- **Unusable:** the tier isn't one of the four, the family is empty, or the ID
  repeats an earlier row (the first one counts). Skip the row.
- **Unusable for one role:** the harness doesn't offer that role's effort for
  that model. Skip the row for that role only.

A row is **eligible** for a role when it isn't skipped, its tier isn't
`frontier`, and it has an effort for the role. A `frontier` tier or a `-` is
the user's setting, not a faulty row.

Every automatic pick is an eligible row. Take family and tier from the table,
not from your own judgment, including what counts as frontier. Never pick a
model the table lacks, even when that leaves a role or a seat empty.

## Picking

Follow the skill's own rules, with these changes. On a tie, the earlier row
wins.

- **Builder:** the best suited eligible row, judged as `sf-ship` says (same
  when moving a stuck builder, skipping providers at their limit).
- **Council seat:** the lightest eligible row of the family that can review
  this change well, judged from the change as `sf-council` says.
- **Stronger model after a round:** the family's eligible row at the next tier
  up that has one. If none does, the seat keeps its model.
- **Added seats and stuck members:** the order under **Missing families** and
  the order for a stuck member's new model stay the same, among eligible rows
  only.
- **Builder's family:** the `Family` of each builder model's row, left out as
  `sf-council` says. Judge it yourself only when the table lacks that model.
- **Effort:** each pick runs at its row's effort for the role, in place of the
  skill's default.

When too few rows are eligible:

- **Reviewers:** run with the seats you have, as **Missing families** says.
- **Builder:** start no build subagent on any model. The opener does that work
  itself, as `sf-ship` says for when none can be started.

A model the user names is used as the skill says without a table: listed or
not, frontier or not. The table covers only the picks left to you.

## Report

Tell the user, in the council report and in the `sf-ship` report (not in the PR
description):

- the table's path;
- each pick, with its tier and effort;
- each model the harness can start that the table lacks and the user didn't
  name, as skipped, unlisted;
- each unavailable or unusable row, with the reason and, when it is only one,
  the role;
- each seat left out, or kept on its model for lack of a stronger one, and why;
- any shortfall: fewer than three seats, a stuck member no model could take
  over, or no eligible builder.

## Matching the harness

- **In T3 Code:** match `Model ID` against the model ids
  `orchestrator_capabilities` returns for providers that can run a child task.
  Its list is short: `search` for an ID it doesn't show before calling the row
  unavailable. Where a provider reports `omittedModels`, `search` for a word
  its model ids share to see the rest. An effort is offered when it is among
  the `values` of that model's effort option (`effort`, `reasoningEffort`,
  `thought_level` and the like). In `delegate_task`, pass the model in `target`
  and that option in `target.options`.
- **Elsewhere:** match against the models the harness's subagents can start,
  and its effort setting. If it has no effort setting, any effort but `-` makes
  the row eligible, and the model runs at the harness's own effort: say so in
  the report.
