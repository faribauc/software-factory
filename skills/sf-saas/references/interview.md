# The interview

Two parts: the **product questions**, always asked, and the **stack table**,
whose defaults stand unless the answers put one in doubt. In "add a piece"
mode, ask only what that piece depends on.

## Product rounds

In order; later rounds depend on earlier answers. Offer options with a
recommendation wherever the answer isn't free text.

**Round 1: the product**

1. In a paragraph: who it's for, what they do with it, what success looks like.
2. Who signs in: individuals, or businesses with teams? *Teams* means
   memberships, roles and invites from day one (`auth.md`); *solo* means one
   tenant per user.
3. Name, slug, apex domain, and the GitHub owner for the private repository.
4. Languages the users read. More than one means translations
   (`translations.md`).
5. Where most users are: the EU, the US (east or west), or elsewhere
   (worldwide included), and any other market the product targets through its
   languages, currencies or marketing. It feeds round 4's tax note, the privacy law check's
   markets and the Region challenge, but doesn't pick the region: that
   defaults to US East.
6. Does it sell to businesses in the EU? Yes raises the Region challenge: ask
   whether those customers require their data hosted in the EU.

**Round 2: the look**

1. The brand personality, in a few words.
2. One to three products whose look the user likes (references), and looks to
   avoid (anti-references). The design phase (`design-phase.md`) starts from
   both.

**Round 3: the shape**

1. Does customers' code call a public API with API keys? *Yes* means WorkOS
   (customers will want enterprise SSO) and the API module (`api.md`); *no*
   means Clerk.
2. For an API product, which extras now: MCP server, `llms.txt` and Markdown
   twins, a TypeScript SDK in its own repository, test environments
   (`development`, `staging` keys)? None is a default. Recommend MCP and
   `llms.txt` when customers use AI coding agents, the SDK once there are
   endpoints worth wrapping.
3. Does an operator need an admin app to see or act on accounts?
4. A marketing site with customer docs, or only the app behind sign-in?

**Round 4: money**

1. Does it charge, now or soon? Billing is Stripe Managed Payments
   (`billing.md`). Say so with both providers' fees from their pricing pages
   on the day, since what a sale costs is the user's call, and offer Polar
   (`billing-polar.md`) when they prefer its fee or an answer gives another of
   the table's reasons.
2. The plans: names, prices, currencies, whether prices include tax, what each
   allows (limits become product metadata, never code), and the plan every new
   account starts on; with Stripe it must be free.
3. The decisions doc's tax note follows round 1's answer on where users are
   (the billing provider is the merchant of record, so it collects tax). Ask
   for the main countries only when that answer was "elsewhere".

**Round 5: accounts and legal**

Two decisions follow from round 1 and aren't asked; the decisions doc states
them. How an account ends: *delete now* for consumer products; *close, then
purge after a retention period with win-back emails* for business products
(`lifecycle.md`). The terms gate: on for business products (accept the current
Terms and Privacy before use, re-prompted on a new version); consumer products
only link the pages.

1. Who writes the legal copy. The skill writes placeholders marked as such.
2. Who operates the product: the business's legal name and address, with the
   province or state and the country; the title and contact of the person
   responsible for protecting personal information; the privacy contact
   email. Nothing is pre-filled. It fills the policy's "operated by" section
   (`legal.md`, "The privacy policy").
3. The privacy law check (`privacy-law-check.md`), after the stack round.

**Round 6: the stack**: only the rows below that the answers put in doubt.

## The stack table

Raise a challenge only when a row's "switch when" holds; otherwise state the
default in the decisions doc and move on.

| Decision | Default | Alternatives | Switch when |
| --- | --- | --- | --- |
| App framework | TanStack Start | Next.js; React Router v7 | A provider the product can't do without only supports Next.js well |
| Runtime | Bun installs packages and runs the servers; the Vite+ toolchain (lint, tests, tasks) runs on Node | Bun everywhere with `bun test` and Biome; Node + pnpm | A dependency the product needs breaks under Bun with no workaround |
| Repo shape | Monorepo, always | Single app | Never by default: a second app then needs no restructure |
| Task runner | `vp run` (Vite+ tasks, dependency order, local cache) | `bun run --filter`; Turborepo | Remote caching is needed before Vite+ has it |
| Lint, format, types | `vp check`: Oxlint with type-aware rules, Oxfmt, type checks | Biome only; Biome + ESLint | Vite+ breaks a TanStack Start build in a way the `vite` override doesn't fix |
| Test runner | `vp test` (Vitest, reading each app's Vite config) | `bun test` | Never by default |
| Database | Turso (libSQL) | Postgres (Railway or Neon); DynamoDB on AWS | Heavy concurrent writes, query latency from Railway to Turso hurts, or the AWS move is near (Postgres moves to RDS as is) |
| Queries | Drizzle | Raw SQL in one module; Kysely | Never by default |
| Migrations | drizzle-kit, applied by Railway's pre-deploy command | Migrate when the connection opens | A single-service product where the deploy step isn't available |
| Hosting | Railway; AWS as the later move | Railway only; Cloudflare Workers; Fly.io | Compliance, a required AWS region or service, traffic Railway can't carry economically, or a managed WAF needed before launch (`deploy-aws.md`) |
| Region | US East (Virginia), Turso next to it (`deploy-railway.md`, "Region"). Tracking stays in the EU whatever the region (`observability.md`) | US West; EU; several regions | A customer contract requires a data location (EU business customers who require EU hosting), or most users are far from US East and latency hurts them. Several regions is a later move, noted in `docs/roadmap.md` |
| API service | Its own Railway service on `api.<domain>`, with webhooks and MCP | Routes inside the dashboard | Never by default |
| Edge protection | Host allow-list, per-IP and per-key limits and body caps in the app; Cloudflare DNS only | Cloudflare proxy and WAF from day one | Abuse shows up, or the product is a likely target from launch |
| Marketing site | Its own Railway service serving the prerendered files | Cloudflare Pages; served by the dashboard | Branch preview URLs for the site matter |
| Auth | WorkOS with a public API, Clerk without | Better Auth; WorkOS everywhere | Derived, not asked |
| Tenancy | Asked: solo or teams | Always one per user; always teams | Asked |
| Operator access | An operator organization with an `admin` role, in WorkOS or Clerk | Allow-list variable; no admin app | Asked through the admin-app question |
| Billing | Stripe Managed Payments | Polar; Clerk Billing; Stripe without Managed Payments | Polar when Stripe's eligibility review refuses the business or the product, when new accounts start on a plan that charges (pay-as-you-go), or when the user picks its lower fee: Stripe adds 3.5% to its processing and Billing fees, about 7% plus 30¢ in all, against Polar's single rate of about 4% to 5% plus 40¢ to 50¢ (December 2026). The other two never by default: Clerk Billing has no tax handling, USD only, on/off features, no 3D Secure, and Stripe alone leaves the tax registrations to us |
| Email | Resend | Postmark; SES | Deliverability problems (Postmark), or already on AWS (SES) |
| Observability | Sentry for errors, traces and cron monitors; PostHog for analytics and replay; one scrubber | PostHog only; Sentry only | Never by default |
| Design system | `packages/ui`, Storybook-first, a story per component and per unique screen, light and dark | `packages/ui` without Storybook; shadcn per app | Never by default |
| Translations | General Translation, generated at build | Paraglide; Lingui | The build can't call a paid service, or translations must be reviewed and committed |
| Env and secrets | Local `.env` files (`repo.md`) | Varlock: a committed, typed `.env.schema`, values from encrypted local files, a secrets manager or the host (`env-varlock.md`) | The user said they don't want secrets in plaintext on disk, or already keeps them in a secrets manager, or the piece being added is the env setup. Varlock adds a dependency and the follow-up questions in `env-varlock.md` |
| Testing | The full kit with coverage gates and Storybook's Vitest addon in Chromium (`testing.md`) | No gates; lighter kit | Never by default |
| Account ending | Delete now for consumer products; close, then purge after retention for business products | The other one | Derived from round 1, not asked |
| Terms gate | On for business products, off for consumer products | Always; never | Derived from round 1, not asked |
| Docs | Area docs, glossary, product brief, `docs:check`, a setup checklist | Add the `setup:check` validator; minimal docs | Add the validator once setup passes a dozen steps |

When an answer contradicts the user's own default, record it in the decisions
doc (*chose X over the usual Y because Z*) and follow it in the issues.
