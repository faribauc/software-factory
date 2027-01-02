---
name: sf-saas
description: Interview the user about a SaaS product they have in mind, challenging each tech decision against their usual stack, then create its repository skeleton and file ordered, accepted foundation issues for the sf-build and sf-ship skills. Inside an existing product, add a missing foundation piece the same way. Use only when the user runs /sf-saas in Claude Code or $sf-saas in Codex.
---

# SaaS

Turn the product the user has in mind into a repository that runs and a queue
of accepted issues that build its foundation. The references say how to build
each piece, so every product is written for its own needs, not copied from a
template.

- **New product** (run outside a product repo, or the user says so): project,
  interview, decisions doc, skeleton, issues. A folder holding only what step 0
  created (a README and an icon) is a new product.
- **Add a piece** (run inside a product repo): read its `AGENTS.md` and docs,
  interview only about the piece, then file its issues. The product's own
  decisions win over these defaults; where they differ, follow the product's
  and say so in the report.

`sf-mobile` and `sf-desktop` run these steps too and read `repo.md`,
`docs-system.md`, `ui.md`, `design-phase.md` and `issues.md`: keep those five
true for any product, not only a SaaS.

## References

Read each when you need it.

| Reference | Holds |
| --- | --- |
| [interview.md](references/interview.md) | Question rounds, stack defaults and alternatives |
| [privacy-law-check.md](references/privacy-law-check.md) | Finding the privacy laws that apply, after the stack round |
| [repo.md](references/repo.md) | Layout, tooling, scripts, CI, product config, env files |
| [env-varlock.md](references/env-varlock.md) | Env with Varlock, when the user picks it |
| [docs-system.md](references/docs-system.md) | The product's internal docs, `docs:check`, the setup checklist |
| [auth.md](references/auth.md) | Tenancy, the tenant boundary, operators, terms gate |
| [auth-workos.md](references/auth-workos.md), [auth-clerk.md](references/auth-clerk.md) | The chosen auth provider's wiring |
| [data.md](references/data.md) | Turso with Drizzle, migrations, entities, purge |
| [billing.md](references/billing.md) | Stripe Managed Payments: plans, provisioning, webhook sync, entitlements |
| [billing-polar.md](references/billing-polar.md) | What changes when the interview picked Polar for billing |
| [api.md](references/api.md) | API keys, the pipeline, metering, environments, MCP |
| [sdk.md](references/sdk.md) | The TypeScript SDK and its own repository |
| [apps.md](references/apps.md) | The shape every app follows, dashboard, admin |
| [site.md](references/site.md) | Marketing site, customer docs, compression |
| [translations.md](references/translations.md) | Translated apps and emails |
| [native-clients.md](references/native-clients.md) | Routes for the product's own mobile and desktop apps |
| [ui.md](references/ui.md) | Design system, Storybook, themes, screens |
| [design-phase.md](references/design-phase.md) | Brand directions, brand, key screens |
| [legal.md](references/legal.md) | Legal pages, the privacy policy |
| [lifecycle.md](references/lifecycle.md) | Export, account ending, retention, purge, unsubscribe |
| [email.md](references/email.md) | Account emails through Resend |
| [observability.md](references/observability.md) | Sentry, PostHog, scrubbing |
| [consent.md](references/consent.md) | Tracking consent |
| [testing.md](references/testing.md) | Test kit, fakes, end to end, accessibility, coverage |
| [deploy-railway.md](references/deploy-railway.md) | Railway, Turso, domains, going to production |
| [deploy-aws.md](references/deploy-aws.md) | The later move to AWS |
| [issues.md](references/issues.md) | The foundation issue catalogue |

## 0. Project

In T3 Code the product gets its own T3 project first, and the rest runs in a
thread there, so its threads, PRs and issues sit together on the dashboard.

1. Ask only the product's name and interview round 1's paragraph.
2. `t3_project_create`, titled with the name, no `workspaceRoot`: T3 makes the
   folder as a git repo with a README, an icon and a first commit. If a project
   of that name exists, ask before going on.
3. `t3_thread_launch` in it (the new `projectId`,
   `workspaceStrategy: { type: "root" }`, titled "<name>: SaaS interview"). Its
   message runs `/sf-saas` (`$sf-saas` for Codex) with the name and the
   paragraph, and says the project was just created, so the interview picks up
   at round 1's remaining questions.
4. Give the user the thread's `link` and stop.

Outside T3 Code, skip this step: create a folder named after the slug, run
`git init` in it, and work there.

## 1. Interview

Follow `interview.md`. Ask as PRINCIPLES.md says, in rounds of three or four
questions grouped by area, each naming what's decided, the default, the
strongest alternative and when it wins, your recommendation first.

- **The user's stack is the default.** Ask about a default only when the
  answers so far put it in doubt; then challenge it out loud.
- **Derived decisions aren't questions:** WorkOS or Clerk, Stripe Managed
  Payments unless a reason in `interview.md` picks Polar, and how an account
  ends and the terms gate, from business or consumer. Say what was derived
  and why.
- **Product and business decisions are always asked**, never defaulted:
  pricing and plan limits, who the users are, legal copy, which paid providers
  to sign up for, the GitHub owner, the domain.
- Stop when every row of `interview.md`'s table has an answer or a stated
  default.

## 2. Decisions doc

Write the outcome as the product's first docs, in the project folder,
uncommitted until the user approves:

- `PRODUCT.md` (`docs-system.md`).
- `docs/architecture.md`: the pieces and where each runs, then **Decisions**,
  one line each (*chose X over Y because Z*), for every row of the interview
  table, kept defaults included. The Region line also says where data lives:
  the apps and the database in that region, PostHog and Sentry in the EU
  (`observability.md`), and the auth provider, the billing provider and
  Resend, US-based companies whatever the region, so nobody reads "EU hosting"
  as all data staying in the EU.
- `docs/roadmap.md`: what was left out on purpose and where it would go.
- The issue plan: this product's issues from `issues.md`, in order.

Show it and get an explicit yes before creating anything. Change it as often
as asked.

## 3. Skeleton

Only after approval:

1. Create the GitHub repository, **private**, under the owner the user named,
   from the project folder:
   `gh repo create <owner>/<slug> --private --source . --remote origin`.
2. Scaffold with the official CLIs (TanStack Start, shadcn, Storybook), never
   hand-written boilerplate. Read the `tanstack-router`, `vite` and `workos`
   skills first when installed.
3. **Design phase first** (`design-phase.md`): set up only the workspace root
   (Bun workspaces, `typescript-config`), the product config package and
   `packages/ui` with Storybook (`ui.md`), start Storybook on 6006 in the
   background and give the user its URL. The user picks a brand direction,
   then sees the brand and the key screens. Change them as often as asked, and
   get an explicit yes before scaffolding the apps or building anything else.
4. Start each app's dev server in the background on its fixed port (`repo.md`)
   the moment the app scaffolds, give the user its URL, and keep them all
   running. After a change Vite can't hot-reload (dependencies, env, Vite or
   workspace config), restart that server and reload the page.
5. Build the rest from `repo.md`: the layout, Vite+ with the `vite` override
   TanStack Start needs, TypeScript, the env module and `.env.example`
   (`.env.schema` with Varlock, `env-varlock.md`), `verify` and the git hooks,
   CI, the step 2 docs plus `AGENTS.md`, `CONTEXT.md`, `docs/README.md` and
   `docs:check`, the test kit's guards (`testing.md`), the theme script in each
   app's document head (`ui.md`), and `.railway/railway.ts` describing the
   services (not applied).
6. Run `verify` until it's green. Commit with short messages and push to
   `main`. Protect `main`: pull requests required, CI must pass.

Never create provider accounts, Railway projects or Turso databases, never
deploy, and never put a secret in a file. Those steps go in the user's setup
checklist (`docs-system.md`).

## 4. Issues

File the plan's issues as `issues.md` says, so `/sf-build` and `/sf-ship` can
take them in order.

## 5. Report

Lead with the repository URL, the T3 project, the running dev servers' URLs
and the approved design stories in Storybook (`Design/Brand` and the
`Screens/*` stories). Then the decisions that differ from the user's defaults
and why, the issues in order with links, the setup steps waiting for the user
(accounts, keys, Railway, Turso, domain), and anything you couldn't verify.

## Rules every product keeps

Each reference has its own area's rules. These hold everywhere:

- **The tenant comes from the server session**, never from input, checked on
  every call. Another tenant's id answers 404, not 403.
- **Our database is the source of truth.** Providers are synced into it; gates
  on the hot path read only it.
- **No plan or tier names in code.** Limits come from the billing provider's
  product metadata.
- **Secrets never live in code, client bundles or committed files.** Only
  public identifiers reach the browser (`VITE_*`).
- **Every browser input is validated on the server**, where it's received.
- **Nothing that needs consent runs before it**, and every browser storage key
  is in the registry (`consent.md`).
- **Every webhook is signature-checked first**, and replays are safe.
- **Writes that must happen once are idempotent:** derived ids, conditional
  writes, claim then act.
- **Hosts are allow-listed** on every server with a public hostname.
- **Tests never touch the network or a real provider.**
- **WCAG 2.2 AA**: labels, keyboard use, focus, contrast, reduced motion.
- **Agents never deploy or create provider accounts** unless asked.
- **The dev servers stay up:** started as early as the work allows, restarted
  after a change they can't hot-reload, never left stopped.
- **Left-out work goes in `docs/roadmap.md`**, not as stubs in the code.
