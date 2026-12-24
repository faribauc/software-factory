# Apps

Every app is TanStack Start on Bun. Read the `tanstack-router` and `vite`
skills before wiring routes or config. The marketing site and customer docs
are in `site.md`, translations in `translations.md`.

## The shape every app follows

- **Data goes through server functions** (`createServerFn`), each with a zod
  validator on its input. No `/api/*` data routes: `/api/*` belongs to the auth
  provider's routes. The product's own mobile apps and bundled desktop apps call
  `apps/api` instead (`native-clients.md`).
- **Server functions are thin.** They call plain handlers in
  `src/server/handlers/` that take `deps` (database, providers, email,
  analytics) and return values. Tests call handlers with test deps; one
  `deps.ts` wires the real ones and is covered end to end.
- **Errors are returned, not thrown**, because status and code don't survive
  serializing a thrown error: `Result<T>` is `{ ok: true, data }` or
  `{ ok: false, error: { status, code, message } }`. `toResult()` maps known
  errors (not found 404, validation 400, forbidden and plan required 403,
  conflict 409, auth 401 or 403) and turns anything else into a generic 500
  reported to Sentry. The client's `unwrap()` throws an `ApiError` into TanStack
  Query.
- **Bootstrap once per process**, as the first request middleware after the
  host allow-list: load `.env.local` locally (unless `<APP>_ENV_FILE=none`;
  with Varlock, no file, `env-varlock.md`), derive the app's URL and the auth
  redirect URI from config unless set, and swap in an in-memory database when
  `<APP>_DB=memory`. Server-only modules are imported dynamically so they stay
  out of the client bundle.
- **`/health`** answers in the server entry, before auth or env loading.
- **Middleware order:** host allow-list, bootstrap, CSRF for server functions,
  auth, then translations.
- The shared plumbing (bootstrap, session reading, `Result`, errors, safe
  redirects, the host allow-list, the theme script from `ui.md`) lives in
  `packages/start-kit`, so every app behaves the same.

## Dashboard (`apps/dashboard`, port 3001)

- **SPA mode** (`defaultSsr: false`): pages render in the browser and all data
  comes from server functions. Keep SSR only if a page must render on the
  server (for example in the account's language before hydration).
- TanStack Query for data (loaders prefetch, mutations invalidate on settle),
  TanStack Table for tables (module-scope features, memoized columns), TanStack
  Form for forms. Inputs are validated twice: the server's validator for
  safety, the form for messages.
- The signed-in layout (`_authenticated`) requires a session (else sign-in with
  the current path), runs provisioning, applies the terms gate, and renders the
  app shell from `@<slug>/ui`.
- Unknown pages say "Page not found"; 4xx errors show the server's message, 5xx
  a retry.
- Foundation pages, by module:

  | Route | Module | Content |
  | --- | --- | --- |
  | `/` | core | The product's home; for API products, plan, usage with a meter and reset date, environments with key counts |
  | `/environments/$id` | API | Keys: create (shown once), rename, revoke with typed confirmation |
  | `/billing` | billing | Plan, listed plans, upgrade, switch, scheduled return and keep, payment method, invoices |
  | `/account` | core | Profile and security (WorkOS widgets, or Clerk's `<UserProfile />`), export my data, close or delete my account |
  | `/team` | teams | Members, roles, invites |
  | `/terms/accept` | terms gate | The gate |
  | `/welcome` | consumer | First-run settings |
  | `/sign-in`, `/sign-up`, `/signed-out`, `/auth/error` | core | Auth routes |

## Admin (`apps/admin`, port 3003)

Same stack and plumbing, its own session cookie, every server function through
`adminCall` (`auth.md`).

- `/`: every tenant with owner, plan (or "Setup pending"), usage against quota,
  status (active, disabled, closed with the purge date), created; a text
  filter. A scan plus a read per row is fine for thousands of tenants; paginate
  past that.
- `/orgs/$orgId`: details, members, environments and keys (revoke with typed
  confirmation), disable with a reason or enable, the retention schedule, the
  audit timeline.
- Every action is attributed (`admin:<userId>`) and audited.
- Left out on purpose: impersonation, refunds, catalogue edits. Operators use
  the providers' dashboards for those.

## Tests

Handlers with test deps; the security registry (`auth.md`); `Result` mapping
with no leaked internals; bootstrap locally and in production; safe redirects.
End to end per page with axe.
