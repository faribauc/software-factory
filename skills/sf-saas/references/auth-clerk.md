# Auth with Clerk

For products without a public API. `auth.md` holds the rules for both
providers.

- `clerkMiddleware()` in `start.ts`, `auth()` on the server, Clerk's
  `<SignIn />`, `<SignUp />` and `<UserButton />` only.
- A `signedIn` function middleware on every customer server function: no
  `userId` → 401 before any database call; handlers get `context.userId` (and
  `context.orgId` with teams).
- One server function answers signed-out visitors (`getSignedInUser`), for the
  root route's guard. A short `isPublicPage` pattern lists the routes open
  signed out: sign-in, sign-up, the legal pages.
- A first-run page (`/welcome`) collects settings that must exist before the
  app works, saved once.
- Clerk's screens follow the app's locale (`@clerk/localizations`).
- With teams, turn on Clerk organizations and mirror memberships into our
  database through Clerk's webhooks (signature checked), so the tenant check
  reads our rows.
- Until billing exists, sign-ups can be Restricted with invitations.
- **Production creates new user ids.** Moving to Clerk's production instance
  gives every user a new id; move their rows with checked SQL
  (`deploy-railway.md`), or go to production before anyone has real data.

## Operator access

A Clerk operators organization with an `admin` role, its id in
`CLERK_ADMIN_ORG_ID`. `requireAdmin` checks the session user's membership and
role in it through Clerk's API on every call. Needs Clerk organizations turned
on.
