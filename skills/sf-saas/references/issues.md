# Foundation issues

After the skeleton is pushed, the foundation is filed as GitHub issues, one per
piece, each small enough for one pull request, in dependency order, so each
`Depends on` points at an issue that exists.

## Filing

First propose each issue's Definition of done, with its checks and test data,
as part of the issue plan, and get the user's confirmation. The `sf-spec`
skill's confirmation and lock rules apply to every issue. Then, for each:

1. `gh issue create` with a title that says what the user gets ("Sign in with
   Clerk and keep each account's data to itself") and a body of two or three
   sentences: the request, and `Depends on #<n>` lines.
2. Post the spec as a comment in the `sf-spec` skill's format (decision
   ACCEPT), starting with the `sf-pr` skill's agent comment line. Context names
   the references the builder must read, by absolute path (`realpath` of the
   skill's directory, then `references/<file>`), since the builder works in the
   product's repo. Copy into the spec the few rules the issue can't be accepted
   without, so it still reads correctly if the skill changes later.
3. Add the `factory` label (create it with `gh label create factory --force`).

Acceptance criteria are checkable from the repo alone: `bun run verify` passes,
a named test proves a named behaviour, a page shows a named thing, a doc
section exists. They include the area doc and the `CONTEXT.md` terms the issue
introduces. Risk is `high` for auth, billing, data, migrations and deletion;
surfaces are `security` for those and `ui` for pages.

A `ui` issue lists `ui.md`. Its Context names `Design/Brand` and, for each page
with its own UI, the screen it reuses (`Screens/<Name>`) or the new screen it
adds, whose stories, one per state, are in its acceptance criteria.

## The catalogue

Include an issue only when its module is in the plan. The skeleton is already
on `main`, so the first issue builds on it.

| # | Issue | Module | Depends on | References |
| --- | --- | --- | --- | --- |
| 1 | Data layer: Drizzle schema for the tenant, membership and audit tables, migrations runner, `freshDb()`, tenant-first repositories | core | skeleton | `data.md`, `testing.md` |
| 2 | Sign-in and the tenant boundary: provider wiring, provisioning (`ensureTenant` or `/welcome`), `customerCall`, the security registry test, auth pages, the app shell with its theme toggle wired, the fake auth provider | core | 1 | `auth.md`, `apps.md`, `ui.md`, `testing.md` |
| 3 | Teams: memberships, roles, invites, the `/team` page | teams | 2 | `auth.md` |
| 4 | Observability and consent: scrubber, Sentry and PostHog in apps and server, event catalogue, the consent gate and storage registry, the banner gating PostHog and Sentry session replay, the storage test | core | 2 | `consent.md`, `observability.md`, `ui.md`, `testing.md` |
| 5 | Email: templates, layout, log and Resend transports | core | 1 | `email.md`, `lifecycle.md` |
| 6 | Legal pages and, for business products, the terms gate. The privacy policy is the `legal.md` baseline plus the decisions doc's Privacy laws, copied into the spec with what each adds | core | 2, 4 | `legal.md`, `auth.md`, `consent.md` |
| 7 | Billing: the provider's client, catalogue and metadata, provisioning, webhook sync, `/billing`, the provider's fake | billing | 2, 5 | `billing.md`, with Polar `billing-polar.md` too, `testing.md` |
| 8 | API service: `apps/api`, host allow-list, rate limits, `/health`, the route list, `dev:api` | API, or native apps | 1 | `api.md`, `deploy-railway.md` |
| 9 | API keys and the pipeline: keys, `withApiKey`, gates, metering, quota emails, the keys page | API | 7, 8 | `api.md` |
| 10 | Test environments: roles granted by plan, environment pages | API, environments | 9 | `api.md` |
| 11 | Admin app: operator access, tenant list and detail, disable and enable, key revoke, audit timeline | admin | 2 (and 9 for keys) | `apps.md`, `auth.md` |
| 12 | Marketing site and customer docs: prerendered site served compressed, docs package, SEO, 404, the consent banner gating PostHog | site | skeleton, 4 | `site.md`, `apps.md`, `ui.md`, `consent.md`, `observability.md`, `deploy-railway.md` |
| 13 | `llms.txt`, `llms-full.txt` and Markdown twins | API, llms | 12 | `site.md` |
| 14 | MCP server: docs tools and product tools through the pipeline | API, MCP | 9, 12 | `api.md` |
| 15 | TypeScript SDK: its own public repository as a submodule, golden fixtures, contract test, trusted publishing | API, SDK | 9 | `sdk.md`, `api.md` |
| 16 | Account ending, consumer: export and Delete my account | delete now | 2 (and 7) | `lifecycle.md` |
| 17 | Account ending, business: export, close and reopen | retention | 7 | `lifecycle.md`, `email.md` |
| 18 | Retention job and purge: the cron script, claims, win-backs, final notice, purge, unsubscribe | retention | 17, 5 | `lifecycle.md`, `email.md`, `deploy-railway.md` |
| 19 | Translations: General Translation wiring, language selector, account language, translated emails | i18n | 2, 5 | `translations.md`, `apps.md`, `email.md` |
| 20 | End-to-end suite: Playwright against built apps, provider mock server, axe in light and dark, the flows built so far | core | 2 | `testing.md` |
| 21 | Deploy: finish `.railway/railway.ts` for every service (built from the repo root), and in `docs/setup.md` each service's watch paths, the production checklist and the smoke steps | core | every other issue filed | `deploy-railway.md`, `docs-system.md` |
| 22 | Native client routes: `/app/v1/*` in `apps/api`, `withSession`, the session route with provisioning, the minimum app versions, idempotency keys, `packages/contract`, shared handlers | native apps (`sf-mobile`, `sf-desktop`) | 2, 8 (and 7 if it charges) | `native-clients.md`, `api.md`, `auth.md`, `billing.md` |

An issue that lists `auth.md` also lists the product's provider file,
`auth-workos.md` or `auth-clerk.md`. Later issues extend issue 20's suite with
their own flows. Any later issue
that adds a tracking tool, an embed or a browser storage key lists
`consent.md`. Any issue that writes a customer docs page lists `site.md`, with
its lean rule copied into the spec. Any that adds a processor or other
recipient lists `legal.md`, updates the policy's processor table and re-runs the privacy law
check (`privacy-law-check.md`). The product's own first feature is filed by the
user through `/sf-spec` once the foundation it needs is in.

## Adding a piece to an existing product

Read the product's `AGENTS.md`, its docs and its open issues, pick the
catalogue rows for the piece, rewrite their dependencies against what already
exists, and file only those. If the product's patterns differ from the
references (another database, another auth provider), the spec follows the
product and says so under Assumptions.

A piece that changes an input of the privacy law check
(`privacy-law-check.md`), such as
a processor, the storage region, the operator, a market, tracking or marketing
email, re-runs the check. Its spec then updates the decisions doc's "Privacy
laws" line, the roadmap and the policy.

## Native apps

A mobile or desktop app is added with the `sf-mobile` or `sf-desktop` skill,
which files its own catalogue on top of this one, as a single list in
dependency order:

1. the backend rows the product doesn't have yet, as that skill's `issues.md`
   picks them;
2. row 22, once per product, for an app that calls these routes. Mobile and
   desktop share it: whichever skill runs first files it, and the other
   depends on it and files only the routes its own app adds;
3. that skill's own rows in the plan;
4. row 21 (deploy) last, so it covers every service above. With no backend,
   there's no deploy row.

In "add to a product" mode, file only what's missing, with dependencies
rewritten against the real issue numbers. When a filed row adds a service
(row 8's `apps/api`) to a product already deployed, file row 21 again for that
service, last.
