# AGENTS.md

## Project overview

The user's agent workflow for Claude Code and Codex, run from T3 Code: skills
in `skills/` and always-on principles in `PRINCIPLES.md`. `./install` links them
into the user's global setup, so a change here applies to every project once
saved.

## Important paths

- `PRINCIPLES.md`: imported into every Claude Code and Codex session.
- `skills/sf-<name>/SKILL.md`: one folder per skill (`sf-spec`, `sf-council`,
  `sf-build`, `sf-ship`, `sf-pr`, `sf-release`, `sf-analyze`,
  `sf-usage`, `sf-saas`, `sf-mobile`, `sf-desktop`), each its own command:
  `/sf-<name>` in Claude Code, `$sf-<name>` in Codex. They install with
  `npx skills add <repo URL>`, or from a checkout with `./install` (links in
  `~/.claude/skills` and `~/.agents/skills`). Each folder must work on its own,
  except that `sf-build` reads `sf-ship`, `sf-ship` reads `sf-council`'s model
  table reference (`references/model-table.md`), `sf-mobile` and `sf-desktop`
  read `sf-saas` (its steps and its shared references), and `sf-desktop` also
  reads `sf-mobile` (its billing and account-deletion rules and minimal
  dashboard list). A skill may keep detail in
  `skills/sf-<name>/references/`, linked from its `SKILL.md`, and scripts in
  `skills/sf-<name>/scripts/`.
- `install`: links skills and principles; backs up whatever it replaces.

## Conventions

- Write every skill and principle in your own words. Other skill packs are
  inspiration only: don't copy their text.
- Skills refer to each other by name and to principles as `PRINCIPLES.md`.
  Keep one source for each rule; link to it rather than repeating it.
- Skill frontmatter has only `name` and `description`. The description says
  when to trigger it.
- Short one-line commit messages.

## Setup and validation

Skills need no packages. Only the `sf-usage` script needs Node, 22.13 or later.

```bash
bash -n install
node --test skills/sf-usage/   # after changing sf-usage
```

After adding or renaming a skill folder, run `./install` again; an edit applies
in the next session. Check that `npx skills add . --list` still finds every
skill: it skips one whose frontmatter isn't valid YAML (an unquoted `: ` in the
description).
