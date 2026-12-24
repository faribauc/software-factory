# Auth and tenancy

Identity is bought, not built: hosted sign-in and the provider's own
components, never custom auth screens. What we own is the **tenant boundary**.

The provider is derived: **WorkOS** when customers' code calls a public API
with API keys (those businesses will ask for enterprise SSO: SAML, directory
sync), **Clerk** otherwise. Read the product's provider file after this one,
`auth-workos.md` or `auth-clerk.md`, and the `workos` skill or Clerk's current
docs before wiring: their SDKs move fast.

## Tenancy is asked

| | Solo | Teams |
| --- | --- | --- |
| Tenant | One per user: a WorkOS organization owned by the user, or the Clerk user itself | An organization (WorkOS or Clerk) with members |
| Check | The tenant row's `ownerUserId` is the session user | An active membership of the session user in the session's organization, checked against our membership rows |
| Roles | None for customers | `owner`, `admin`, `member` at least; the product names its own |
| Invites | None | Invite by email through the provider, accepted into the organization; seats counted if billing needs it |
| Billing | Per tenant | Per organization; only owners and admins manage it |

Teams from day one costs more now and far less than adding members later,
which touches every tenant check, billing and the admin app.

## Rules for both providers

- **The tenant id comes from the server session**, never from input, and is
  re-checked against our database on every call, so a purge or a removed member
  takes effect at once.
- **Every data function takes the tenant id first** and filters by it. Another
  tenant's row behaves like a missing one: 404, never 403.
- **One guard per kind of caller**, wrapping every server function:
  `customerCall` for customers, `adminCall` for operators. No session → 401
  before any database call.
- **A security registry test** reads every server function's source and fails
  when one skips its guard, takes input without a validator, or skips the terms
  gate. A short allow-list holds each exception with its reason (the "who's
  signed in" probe, provisioning, the terms acceptance). For handlers that take
  ids, it calls each with another tenant's ids and expects 404.
- **Redirects are same-origin paths only.**
- **CSRF:** keep TanStack Start's CSRF middleware for server functions; listing
  `requestMiddleware` replaces the default, so include it explicitly.
- **Sign-out** returns to a public `/signed-out` page.
- **Turn off the provider's self-service account deletion**: it would leave our
  data behind. Accounts end through our own flow (`lifecycle.md`).

## Operator access

An operator organization with an `admin` role, as the provider file says. The
admin app **fails closed** without the org id, and uses its own cookie name or
Clerk instance settings so the two apps' sessions don't collide on localhost.
Nobody is seeded: members are added by hand.

## Terms gate (business products)

- `LEGAL.termsVersion` and `LEGAL.privacyVersion` in config form the current
  version. Bumping one re-prompts everyone.
- Provisioning reports `needsTerms`; the signed-in layout redirects to
  `/terms/accept?redirect=<target>` until it's accepted.
- Acceptance stores the version and time on the tenant, with an audit and an
  analytics event.
- Until then server functions refuse with `403 terms_required`, except the
  acceptance itself. The gate never blocks the public API.

Consumer products link the legal pages from the sign-in page instead.

## Tests

Guard unit tests (no session, no org, someone else's org, non-member, removed
admin, missing operator org); the security registry test; provisioning (first
sign-in once, concurrent first sign-ins make one org, a provider outage then a
retry, reactivation, a disable surviving it); invites and roles with teams; end
to end through the fake provider (`testing.md`): hosted sign-in, return to the
requested page, sign-out, the open-redirect guard.
