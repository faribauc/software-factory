# The interview

Two parts: the **product questions**, always asked, and the **stack table**,
where the user's defaults stand unless the product's answers put one in doubt.
In "add a piece" mode, ask only the questions that piece depends on.

## Product rounds

Ask these in order; later rounds depend on earlier answers. Offer options with
a recommendation wherever the answer isn't free text.

**Round 1: the product**

1. In a paragraph: who it's for, what they do with it, what success looks like.
2. Who signs in: individuals, or businesses with teams? *Teams* means
   memberships, roles and invites from day one (`auth.md`); *solo* means one
   tenant per user.
3. Name, slug, apex domain, and the GitHub owner for the private repository.
4. Languages the users read. More than one means translations (`apps.md`).
5. Where are most users: the EU, the US (east or west), or elsewhere
   (worldwide included)? This gives the tax note in round 4, the starting
   point for the privacy law check's markets, and the Region challenge. It
   doesn't pick the region on its own: the Region row defaults to US East.
6. Does it sell to businesses in the EU? Yes raises the Region challenge: ask
   whether those customers require their data hosted in the EU.

**Round 2: the look**

1. The brand personality, in a few words.
2. One to three products whose look the user likes (references), and looks to
   avoid (anti-references). The design phase (`ui.md`) starts from both.

**Round 3: the shape**

1. Does customers' code call a public API with API keys? *Yes* means WorkOS
   for auth (customers will want enterprise SSO) and the API module (`api.md`).
   *No* means Clerk.
2. For an API product, which extras now: MCP server, `llms.txt` and Markdown
   twins, a TypeScript SDK in its own repository, test environments
   (`development`, `staging` keys)? None is a default; each is added only when
   it's relevant. Recommend MCP and `llms.txt` when customers use AI coding
   agents, the SDK once there are endpoints worth wrapping.
3. Does an operator need an admin app to see or act on accounts?
4. A marketing site with customer docs, or only the app behind sign-in?

**Round 4: money**

1. Does it charge, now or soon? Billing is Stripe Managed Payments
   (`billing.md`). Say so with both providers' fees from their pricing pages
   on the day, since what a sale costs is the user's call, and offer Polar
   (`billing-polar.md`) when they prefer its fee or an answer gives another of
   the table's reasons.
2. The plans: names, prices, currencies, whether prices include tax, and what
   each allows (limits become product metadata, never code). Which plan every
   new account starts on; with Stripe it must be free.
3. The tax note in the decisions doc comes from round 1's answer on where
   users are (the billing provider is the merchant of record, so it collects
   tax). Ask for the main countries only when that answer was "elsewhere".

**Round 5: accounts and legal**

1. How does an account end? *Delete now* for consumer products; *close, then
   purge after a retention period with win-back emails* for business products
   (`lifecycle.md`). Recommend by the round 1 answer.
2. Terms gate: on for business products (accept the current Terms and Privacy
   before use, re-prompted on a new version); consumer products only link the
   pages. Confirm.
3. Who writes the legal copy. The skill writes placeholders marked as such.
4. Who operates the product: the business's legal name and address, with the
   province or state and the country; the title and contact of the person
   responsible for protecting personal information; and the privacy contact
   email. Nothing is pre-filled. The answer fills the policy's "operated by"
   section (`lifecycle.md`, "The privacy policy").
5. The privacy law check (below) runs after the stack round, once the stack
   is settled.

**Round 6: the stack**, only for rows below the answers put in doubt, plus the
"Env and secrets" row, always asked for a new product or when the piece being
added is its env setup.

## The stack table

Each row: the default, the alternatives the user weighed, and when an
alternative should win. Raise a challenge only when its "switch when" holds;
otherwise state the default in the decisions doc and move on.

| Decision | Default | Alternatives | Switch when |
| --- | --- | --- | --- |
| App framework | TanStack Start | Next.js; React Router v7 | A provider the product can't do without only supports Next.js well |
| Runtime | Bun installs packages and runs the servers; the Vite+ toolchain (lint, tests, tasks) runs on Node | Bun everywhere with `bun test` and Biome; Node + pnpm | A dependency the product needs breaks under Bun with no workaround |
| Repo shape | Monorepo, always | Single app | Never by default: the user chose one layout so a second app needs no restructure |
| Task runner | `vp run` (Vite+ tasks, dependency order, local cache) | `bun run --filter`; Turborepo | Remote caching is needed before Vite+ has it |
| Toolchain: lint, format, types | Vite+ `vp check`: Oxlint with type-aware rules, Oxfmt, type checks | Biome only; Biome + ESLint | Vite+ breaks a TanStack Start build in a way the `vite` override doesn't fix |
| Test runner | `vp test` (Vitest, reading each app's Vite config) | `bun test` | Never by default |
| Database | Turso (libSQL) | Postgres (Railway or Neon); DynamoDB on AWS | Heavy concurrent writes, query latency from Railway to Turso hurts, or the AWS move is near (Postgres moves to RDS as is) |
| Queries | Drizzle | Raw SQL in one module; Kysely | Never by default |
| Migrations | drizzle-kit migrations applied by Railway's pre-deploy command | Migrate when the connection opens | A single-service product where the deploy step isn't available |
| Hosting | Railway; AWS as the later move | Railway only; Cloudflare Workers; Fly.io | Compliance, a required AWS region or service, traffic Railway can't carry economically, or a managed WAF needed before launch (`deploy-aws.md`) |
| Region | US East (Virginia) for every product, with Turso next to it (`deploy-railway.md`, "Region"). Tracking stays in the EU whatever the region (`observability.md`) | US West; EU; several regions | A customer contract requires a data location (EU business customers who require EU hosting), or most users are far from US East and latency hurts them. Several regions is a later move, noted in `docs/roadmap.md` |
| API service | Its own Railway service on `api.<domain>`, with webhooks and MCP | Routes inside the dashboard | Never by default |
| Edge protection | Host allow-list, per-IP and per-key limits and body caps in the app; Cloudflare DNS only | Cloudflare proxy and WAF from day one | Abuse shows up, or the product is a likely target from launch |
| Marketing site | Its own Railway service serving the prerendered files | Cloudflare Pages; served by the dashboard | Branch preview URLs for the site matter |
| Auth | WorkOS with a public API, Clerk without | Better Auth; WorkOS everywhere | Derived, not asked |
| Tenancy | Asked: solo or teams | Always one per user; always teams | Asked |
| Operator access | WorkOS: operator organization with an `admin` role. Clerk: a Clerk operators organization with an `admin` role | Allow-list variable; no admin app | Asked through the admin-app question |
| Billing | Stripe Managed Payments | Polar; Clerk Billing; Stripe without Managed Payments | Polar when Stripe's eligibility review refuses the business or the product, when new accounts start on a plan that charges (pay-as-you-go), or when the user picks its lower fee: Stripe adds 3.5% to its processing and Billing fees, about 7% plus 30¢ in all, against Polar's single rate of about 4% to 5% plus 40¢ to 50¢ (December 2026). The other two never by default: Clerk Billing has no tax handling, USD only, on/off features, no 3D Secure, and Stripe alone leaves the tax registrations to us |
| Email | Resend | Postmark; SES | Deliverability problems (Postmark), or already on AWS (SES) |
| Observability | Sentry for errors, traces and cron monitors; PostHog for analytics and replay; one scrubber | PostHog only; Sentry only | Never by default |
| Design system | `packages/ui`, Storybook-first, a story per component and per unique screen, light and dark | `packages/ui` without Storybook; shadcn per app | Never by default |
| Translations | General Translation, generated at build | Paraglide; Lingui | The build can't call a paid service, or translations must be reviewed and committed |
| Env and secrets | Local `.env` files: `.env.example` committed, `.env.local` ignored, read by `packages/env` (`repo.md`) | Varlock: a committed, typed `.env.schema`, with values from encrypted local files, a secrets manager or the host (`env-varlock.md`) | Asked, recommending local files. Varlock when the user doesn't want secrets in plaintext on disk, or already keeps them in a secrets manager. It adds a dependency and the follow-up questions in `env-varlock.md` |
| Testing | The full kit, coverage gates included (`testing.md`) | No gates; lighter kit | Never by default |
| Account ending | Asked: delete now or retention | Always one of them | Asked |
| Terms gate | Business products | Always; never | Asked to confirm |
| Docs | Area docs, glossary, product brief, `docs:check`, a setup checklist | Add the `setup:check` validator; minimal docs | Add the validator once setup passes a dozen steps |

When the user's answer contradicts their own default, record it in the
decisions doc as a decision (*chose X over the usual Y because Z*), and follow
it in the issues.

## The privacy law check

It runs after the stack round, once the operator, the Region and the
processors are settled. If any of its inputs (below) changes later, run it
again for that change and have the user confirm again. It finds the privacy
laws that apply to this product, so the policy (`lifecycle.md`, "The privacy
policy") can add what each one asks. The skill names no law itself; the check
does, for each product. Say plainly that this is not legal advice.

**Inputs:**

- where the operator is;
- the markets the product targets, confirmed with the user whatever round 1's
  answer was: through its languages, currencies or marketing, starting from
  round 4's countries when it asked for them;
- business or consumer product, and whether it sends marketing email and uses
  tracking;
- where data is stored: the Region row, the EU for tracking
  (`observability.md`), and every processor or other recipient in the plan,
  including the hosting and database processors, each with its company's
  country.

**Scope.** Privacy laws, plus the rules on cookies and device storage and on
marketing email. Check the laws of:

- the operator's own jurisdiction, at every level (national, and provincial or
  state);
- each targeted market;
- each market the product reaches through what it does there, such as tracking
  people;
- a place where data is stored, only where its law reaches the operator.

A law that applies through the operator's own establishment covers all its
users, wherever they are. Every other market becomes one question: accept its
users as they come, or block them.

**For each law that applies:**

- its name;
- its regulator or enforcer (a cookie or email rule may have a different one
  from the privacy law), with a link to where to complain if one exists;
- a link to an official source, marked as read, read through a fallback
  (named), or not read: from memory, or seen only in search results;
- one line on why it applies;
- what it adds to the policy beyond the baseline;
- the operator's work it requires outside code: an assessment, a written
  agreement, a representative, a registration, a breach register and notices.

Search by jurisdiction and topic, never with the operator's name, its address
or the product's name.

**When an official site blocks automated reading**, use the first fallback
that loads, skipping any hosted on the same blocked site, and name it:

1. the official gazette, or the amending act (then say later amendments
   weren't checked);
2. the regulator's own guidance, or its published copy of the law;
3. another government's official copy.

**Ask a deciding question** for anything unclear rather than guessing, each
with the assumption used until the user answers:

- whether a law with reach outside its borders applies;
- scale thresholds: yearly revenue, users per market;
- whether children (under 16, or under 13) will use the product;
- whether to block a market rather than comply with its law;
- any recipient whose company country is unknown.

**Report in this order:** the inputs and the assumed markets, the laws that
apply, the laws checked that don't apply (one line each on why), then the
deciding questions. The user confirms the list.

**Record** in the decisions doc an "Operator" line and a "Privacy laws" line:
each law with its regulator and complaint link, its source and how it was read,
what it adds and the operator's work, plus each deciding question's answer, or
the assumption still in use when the user defers it. A market the user blocks is
recorded there too. The operator's work goes in `docs/roadmap.md` as a
pre-launch list marked "not code" (`lifecycle.md`); blocking a market, when
chosen, is a separate pre-launch roadmap item.
