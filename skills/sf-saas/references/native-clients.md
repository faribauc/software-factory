# Native clients

How a product's backend serves its own mobile and desktop apps (the `sf-mobile`
and `sf-desktop` skills). A browser app calls server functions. A native app
can't, so it calls HTTP routes made for it. These routes aren't the public API:
no API keys, no customer docs, not in the SDK.

## Where they live

- `apps/api` serves them under `/app/v1/*`. A product with no public API gets
  `apps/api` for them, with the hosting and self-protection rules in `api.md`
  (host allow-list, rate limits, body cap, `/health`). Webhooks may stay in the
  dashboard.
- **Installed apps lag.** People run old versions for months, and a store
  review delays every fix. Routes change only in ways every supported version
  understands. A breaking change is a new path (`/app/v2/...`) while the old
  one is still in use.
- Each app sends `X-App-Client` (`mobile` or `desktop`) and `X-App-Version`.
  The minimum supported version per client lives in `packages/config`. An
  older or missing version gets `426 upgrade_required`, and the app shows an
  "update the app" screen.

## The pipeline (`withSession`)

Every app route is a small handler wrapped in one function, so no route can
skip a gate, in this order:

1. **Authenticate** the bearer token: the auth provider's session token (a
   Clerk session token, or a WorkOS access token), verified on the server with
   the provider's SDK against the configured issuer, keys and application (the
   WorkOS `client_id`). Failure → `401 unauthorized`.
2. **Check the app version** → `426`.
3. **Resolve the tenant** from the verified token's user and organization only,
   never from a header or the body, re-checked against our database with the
   same answers as `customerCall` (`auth.md`). A user with no tenant gets
   `409 session_required`. A disabled or closed tenant, or a removed member,
   gets `403 organization_unavailable` (`api.md`). Another tenant's id answers
   404.
4. **The terms gate**, for products that have one: `403 terms_required`, and
   the app sends the user to accept on the web.
5. **Validate** the input with the route's zod schema → `400`.
6. **Call the handler** with `deps`, and map its `Result` to JSON with the
   status from `toResult()` (`apps.md`). Handlers check entitlements from our
   database, as the dashboard's do (`billing.md`), never from the app.

The rate limits, `429` answers and body cap follow `api.md`, with a per-user
limit beside the per-IP one. Tokens never reach logs, Sentry or PostHog
(`observability.md`).

**Starting a session (`POST /app/v1/session`).** The one route that may create
or reopen a tenant, called by the app right after sign-in and after a `409
session_required`. It runs steps 1 and 2, then:

- confirms the user still exists with the auth provider, so a token issued
  before the account was deleted can't bring it back (`401 unauthorized` if
  not);
- runs the product's provisioning, as the dashboard does on sign-in
  (`ensureTenant` with WorkOS, reopening a closed tenant the same way); a
  disabled tenant gets `403 organization_unavailable`;
- answers `{ refreshSession: true, organizationId }` when the token must be
  refreshed into the tenant's organization (WorkOS), and the app refreshes into
  that organization and calls it again before any other route;
- answers `{ setupRequired: true }` while the product's first-run settings
  (`/welcome`) aren't saved yet, and the app shows its own first-run screen,
  which saves them through this route.

**Retried writes.** A write an app may retry (an offline queue, a lost
response) carries an `Idempotency-Key`. The server stores the key with the
tenant, a hash of the request and the result, inserted in the same transaction
as the write. A repeat with the same request gets the stored result; the same
key with a different request gets `422 idempotency_key_reused`. Keys are kept
longer than the app's offline queue may wait, a period stated in config.

## One copy of the logic

- The handlers that a dashboard server function and an app route both need
  move to a shared package when the second caller appears. Never copy one.
- Each route's input and output schemas live in `packages/contract`: zod
  schemas and their types, no server code. The app's typed client imports
  them, so a breaking change fails type checks in the app.

## Tests

- The security registry test (`auth.md`) also reads every app route and fails
  when one skips `withSession` or a schema. The session route is its listed
  exception: it runs steps 1 and 2 only.
- One test per answer: a missing or bad token, a token for another
  application, an old or missing app version, no tenant (`409`), a closed or
  disabled tenant, another tenant's id, the terms gate, invalid input, a
  repeated idempotency key and a reused one.
- The session route, one test per answer: a user who has never opened the
  dashboard gets a usable tenant (with WorkOS, the second call after the
  refresh succeeds); first-run settings not saved yet answer `setupRequired`;
  a disabled tenant answers `403`; a still-valid token after the account was
  deleted answers `401` and creates nothing.
- The app's client runs against the routes on the test kit's in-memory
  database and fake auth provider (`testing.md`), with tokens the same verifier
  accepts, so contract drift shows up in `verify`.
