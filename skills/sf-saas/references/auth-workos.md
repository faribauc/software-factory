# Auth with WorkOS

For products with a public API. `auth.md` holds the rules for both providers.

## Provisioning (`ensureTenant`)

Runs from the signed-in layout before any page loads, on every visit,
idempotent and cheap once done. It runs on sign-in rather than from a webhook,
so the app and API work at once.

1. Find the user's organization by `externalId` = their user id, or create it
   ("<first name>'s account", idempotency key `tenant-<userId>`); read back a
   concurrent creation. With teams, a user arriving from an invite joins that
   organization instead.
2. Ensure the membership and role.
3. Ensure our organization row (conditional insert), reopening it if it was
   closed; an operator's disable survives.
4. Ensure the default environment and the default subscription when those
   modules exist.
5. Switch the session to the tenant organization if it isn't there.
6. On creation or reactivation only: audit event, welcome or reactivated email,
   analytics event.

If a provider fails midway, the page says "We couldn't finish setting up your
account" with a retry; the next attempt picks up where this one stopped.

## Wiring

- Tenant organizations carry the owner's user id as `external_id`, so webhooks
  tell them from the operator organization, which has none.
- The profile and security pages use WorkOS's widgets with a server-minted
  widget token.
- The webhook handles `organization.deleted` for tenant organizations by
  purging (`lifecycle.md`); everything else is logged and answered 200. The
  signature is checked first (`WorkOS-Signature: t=…, v1=…`, HMAC-SHA256 of
  `t.body`, a few minutes' tolerance).
- Code outside the apps (webhooks, jobs) may call WorkOS through a small
  `fetch` client for the few calls it needs, so MSW can intercept it.
- Setup: roles `customer` (default) and `admin`; redirect URIs
  `<app>/api/auth/callback` per app; the sign-in endpoint
  `<dashboard>/api/auth/sign-in`; sign-out redirects to each app's
  `/signed-out`; staging environment for development; cookie password from
  `openssl rand -base64 32`.

## Operator access

An operator organization created by hand, its id in `WORKOS_ADMIN_ORG_ID`, with
no external id. `requireAdmin` needs a session on that organization and an
active `admin` membership, checked against WorkOS on every call so a removed
admin is out at once. A customer session never counts, even for someone who is
also an admin; page load switches an admin's session onto the operator
organization.
