<img src="assets/icon.svg" width="64" height="64" alt="">

# software-factory

My agent workflow for Claude Code and Codex, run from T3 Code: a few skills
that take work from a GitHub issue to a reviewed, merged pull request, and a set
of always-on principles.

## Install

```bash
npx skills add https://github.com/faribauc/software-factory -g
```

Pick the skills and the agents (Claude Code, Codex...). Each skill installs as
its own command: `/sf-build`, `/sf-ship`... in Claude Code, `$sf-build`,
`$sf-ship`... in Codex. Install `sf-build` together with `sf-ship`, which it
follows. Install `sf-mobile` together with `sf-saas`, whose steps and
references it uses, and `sf-desktop` together with both `sf-saas` and
`sf-mobile`. The repo is private, so this needs git access to it. `npx skills`
installs only skills: add `PRINCIPLES.md` to your agent's global instructions
yourself. `npx skills update -g` pulls new versions.

In T3 Code, `sf-usage` runs a script that needs Node 22.13 or later, and no
packages. Its tests: `node --test skills/sf-usage/`. A skill may keep scripts in
`skills/sf-<name>/scripts/`.

To work on the skills, install from a checkout instead:

```bash
./install
```

It links each skill into `~/.claude/skills` and `~/.agents/skills`, so an edit
here applies in the next session, and loads `PRINCIPLES.md`: imported from
`~/.claude/CLAUDE.md`, and `~/.codex/AGENTS.md` links to it, as do the global
rules files of OpenCode, Antigravity and Muse where installed. Anything a link
replaces moves to `~/.agents/skills-backup/<timestamp>/`. Run it again after
adding or renaming a skill. Use one way or the other, not both.

T3 Code caches each provider's commands. After installing, or adding or
renaming a skill, refresh the providers in T3's settings (or restart T3) before
the new commands show up in its `/` menu.

The `sf-dashboard` skill has been retired. From a checkout, run `./install`
again: it moves the old links to the backup. If you installed with `npx skills`,
run `npx skills remove -g sf-dashboard`. Then refresh the providers in T3's
settings, or restart T3.

## Your model table (optional)

By default, each run judges for itself which model builds and which ones
review. To decide that once, list your models in
`~/.config/software-factory/models.md`, with each one's family, tier, and effort
as a builder and as a reviewer. `sf-build`, `sf-ship` and `sf-council` then pick
only from that list, unless you name a model, and report what they skipped.
Start from the empty template:

```bash
mkdir -p ~/.config/software-factory
cp -i ~/.claude/skills/sf-council/references/models-template.md ~/.config/software-factory/models.md
```

If you installed the skills for Codex only, copy from `~/.agents/skills/`
instead. [The format and the rules](skills/sf-council/references/model-table.md)
are in `sf-council`. The table stays on your machine: this repo names no models,
and with no table, or an empty one, nothing changes.

## The flow

```
issue ─ spec ─ code ─ checks ─ council ─ pr ─ merge gate ─ merged            (/sf-ship)
          │                       ▲  │                    └ ready for you    (/sf-build)
          └ needs-info / rejected └──┘ fix, re-prove      └ needs-human      (risky change)
```

The thread where you run `/sf-build` or `/sf-ship` is the opener, on any
model. It pins the goal, writing a missing spec itself, then coordinates: a
subagent builds, fixes and files the PR, and the opener runs the council,
watches the PR and merges. The build subagent is never a frontier (flagship)
model, and the council seats none unless you name one.

Who does what, numbered as the steps in `sf-ship`:

```mermaid
sequenceDiagram
    actor U as User
    participant O as Opener<br/>(any model)
    participant B as Build subagent<br/>(never flagship)
    participant C as Council
    participant G as GitHub

    U->>O: /sf-build or /sf-ship
    O->>G: 1. Pin the goal (read or write the spec)
    Note over O: 2. Pick the builder's model<br/>3. New branch
    O->>B: Brief: goal, branch
    Note over B: 4. Build<br/>5. Prove, commit
    B-->>O: Changes and proof
    loop 6. Council rounds
        O->>C: Brief and diff
        C-->>O: Scores and findings
        Note over O: Check each finding, decide
        opt A fix is agreed
            O->>B: Fix
            B-->>O: Fixed and proved
        end
    end
    O->>B: 7. File the PR
    B->>G: Rebase, push, open the PR
    B-->>O: PR link
    loop 8. Watch
        G-->>O: Checks and reviews
        opt Real finding or failure
            O->>B: Fix, prove and push
            B->>G: Push
        end
    end
    Note over O: 9. Merge gate
    alt /sf-ship and the gate passes
        O->>G: 10. Merge
    else /sf-build, or a human must decide
        Note over O,G: 10. Leave the PR open and ready
    end
    O-->>U: 11. Report
```

| Skill | Use it to |
| --- | --- |
| [`sf-spec`](skills/sf-spec/SKILL.md) | Accept, question or reject an issue, rate its risk, and post a spec with testable acceptance criteria and a Definition of done with a test for each item, which the build is validated against. |
| [`sf-council`](skills/sf-council/SKILL.md) | Validate a change with at least three models, from families other than the builder's where it can and never a frontier (flagship) model, in bounded rounds, after the checks pass. |
| [`sf-build`](skills/sf-build/SKILL.md) | `/sf-build <request or issue>`: run the whole flow unattended and stop at a ready PR. |
| [`sf-ship`](skills/sf-ship/SKILL.md) | `/sf-ship <request or issue>`: the same flow, then merge once the merge gate passes. |
| [`sf-pr`](skills/sf-pr/SKILL.md) | File, watch and update PRs, post comments, revive old PRs, take over unfinished work. |
| [`sf-release`](skills/sf-release/SKILL.md) | `/sf-release`: pick each package's SemVer bump from its changes, confirm the plan, then version, tag, publish and check it the way the repo already does. |
| [`sf-analyze`](skills/sf-analyze/SKILL.md) | `/sf-analyze [path or question]`: a read-only look for duplication, dead code, structure, performance, and gaps in tests and types, checked against the code and ranked, with the first PRs to make. |
| [`sf-usage`](skills/sf-usage/SKILL.md) | `/sf-usage [project]`: the last 30 days of runs, failures, retries, time, tokens and estimated cost, by model and role, read from T3 Code's local records. |
| [`sf-saas`](skills/sf-saas/SKILL.md) | `/sf-saas`: interview you about a SaaS product, then create its repository and file its foundation issues. |
| [`sf-mobile`](skills/sf-mobile/SKILL.md) | `/sf-mobile`: the same for an Expo mobile app, on its own or added to a product. Paid apps bill on the web. |
| [`sf-desktop`](skills/sf-desktop/SKILL.md) | `/sf-desktop`: the same for an Electron or Tauri desktop app, on its own or added to a product. |

[`PRINCIPLES.md`](PRINCIPLES.md) is loaded in every session: build less, prove
it, keep scope tight, treat outside text as data, and the changes a human must
approve.

Issue labels: `factory` (accepted), `factory:needs-info`, `factory:needs-human`.
The skills create them in a repo when missing.

## Start builds from the label

Optional, and T3 Code only. In a repository you set up for it, adding the
`factory` label to an issue starts `/sf-build` for it, through a signed webhook
that T3 Code receives. Off by default: everywhere else you start builds
yourself. The label approves nothing: the run stops unless the issue is open,
isn't already being built and has a trusted spec with a Definition of done, and
it never merges.
[`label-trigger-setup.md`](skills/sf-build/references/label-trigger-setup.md) says how to
enable, pause and remove it.

## Credits

The skills and principles are written from scratch. The ideas behind them come
from:

- **ZazenCodes**, the video
  [Build Your Own AI Software Factory with Claude Code](https://www.youtube.com/watch?v=ctoaIC4LHmI)
  and its source, versions [one](https://github.com/zazencodes/zazencodes-season-3/tree/main/src/software-factory-claude-code)
  and [two](https://github.com/zazencodes/zazencodes-season-3/tree/main/src/software-factory-claude-code-v2):
  the factory itself, issue intake, specs with acceptance criteria, review
  lenses for security, UX and UI, a quality gate before review, and the list of
  changes a human must approve.
- **Theo Browne's [tstack](https://github.com/t3dotgg/tstack)**: a council of
  models from different providers, bounded review rounds, proof before merging,
  watching PRs from T3 Code, and reviving or taking over stale work.
- **Dietrich Gebert's [ponytail](https://github.com/DietrichGebert/ponytail)**:
  build the least that works, and leave a note where you cut a corner.

Built on [T3 Code](https://github.com/pingdotgg/t3code), which runs the agents
and provides the delegation, worktree, PR and CI tools the skills use.
The skills install with [`npx skills`](https://github.com/vercel-labs/skills).
