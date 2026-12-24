# Billing (Stripe Managed Payments)

Every product that charges uses Stripe with Managed Payments, whichever auth
provider it has, unless the interview picked Polar (`interview.md`); then
[billing-polar.md](billing-polar.md) replaces the Stripe parts of this page.
With Managed Payments Stripe is the merchant of record: it collects and remits
sales tax, VAT and GST, charges in the customer's currency, and owns payments,
invoices, receipts, disputes and transaction support. We own one subscription
row per tenant, kept in sync by webhooks, and every gate reads that row.

Clerk Billing was weighed and declined as a default: no tax handling, USD only,
on/off features with no limits or metering, and payments needing 3D Secure fail.

## What Managed Payments limits

Stripe is the merchant of record only for a sale that meets all of these. Read
its eligibility and "update checkout" pages when building, because the lists
change.

- **The account passed Stripe's eligibility review**, which looks at the
  business's country and type. No Connect platforms or marketplaces.
- **The product is digital and fully automated** (SaaS, software, hosted
  services), and carries an eligible tax code. Work a person delivers and
  physical goods don't qualify.
- **The sale goes through a Checkout Session** (hosted or embedded) created
  with `managed_payments: { enabled: true }`, on API version `2025-03-31.basil`
  or later. Not Elements, not Payment Intents, and **never a subscription
  created through the Subscriptions API**.
- No invoice items added to a subscription and no one-off invoices, so nothing
  is charged between renewals.
- Checkout has no field for a customer's VAT or GST number, no custom domain
  and no custom text by the pay button. Statements read
  `LINK.COM* <descriptor>`, and receipts come from Link.
- Stripe can refund a customer itself: in some cases within 60 days, and when
  we leave its question unanswered for 48 hours. Refunds and lost disputes come
  out of our balance.

Stripe's pages don't say how these behave on a managed subscription. Prove each
in the sandbox before building on it, and say in the pull request what you saw:
changing the price with proration, the Customer Portal's plan and cancel
controls, and metered prices.

## Rules

- **No tier names in code.** Plan identity and limits come from Stripe product
  metadata, copied onto our row. One function, `resolveEntitlements`, turns the
  row into what the tenant may use.
- **Gates never call Stripe.** The API, the apps and the jobs read our row.
- **An open tenant always has a plan.** The default plan is free and is only
  our row: it has no Stripe subscription, because one made outside Checkout
  isn't managed. When a paid subscription ends, sync puts the tenant back on
  it. Closed and purged tenants are never re-seeded.
- **A paid plan starts in Checkout.** Nothing else creates a Stripe
  subscription.
- **One Stripe customer per tenant**, created at the first checkout with
  `metadata.orgId`, its id stored on the tenant.
- **Every checkout carries the tenant**: `client_reference_id` and
  `subscription_data.metadata.orgId`.
- **Sandbox in development, live in production.** The key decides, so the
  setup check refuses a live key outside production and a test key in it.

## Plan metadata

On the Stripe product. A plan is one product, sold at its `default_price`;
monthly and yearly are two products.

| Key | Value | Meaning |
| --- | --- | --- |
| `default` | `true` | Exactly one product, and it is free: where every new or reactivated tenant starts. With several, the oldest wins and the rest are reported |
| `listed` | `true` | Shown in the plan list |
| `environments` | `development,staging` | Extra environments allowed (API products), limited to roles the product offers |
| `usage_quota` | `10000` | Units per billing period, a hard stop; absent means uncapped |
| product limits | e.g. `max_projects=5`, `seats=10` | Any other limit, read by the same parser |

The parser reports unusable values (unknown roles, bad numbers) instead of
guessing, and the logs and setup checks surface them. The setup check also
reports a listed product with no eligible tax code, a default product that
charges, and a price whose `tax_behavior` differs from the decisions doc (tax
is added on top unless the price says `inclusive`).

## Client

The official `stripe` package, with `apiVersion` pinned and
`Stripe.createFetchHttpClient` given a function that calls the global `fetch`
when invoked, so `fetch` is resolved per call and MSW sees it. Use products,
customers, Checkout Sessions, subscriptions, Customer Portal sessions and
invoices, and read only the fields this page names.

From `2025-03-31.basil` the billing period is on the subscription item
(`items.data[0].current_period_start` and `_end`), not on the subscription.

The key is a restricted key with exactly: products and prices read; customers,
Checkout Sessions, subscriptions and Customer Portal write; invoices read.

## Lifecycle

**Provisioning** (`ensureDefaultSubscription`, at sign-up and reactivation):
stop if the tenant has a row with an active plan; otherwise write the row for
the default product with a conditional insert. It makes no Stripe write, so
sign-up doesn't wait on Stripe beyond the cached catalogue.

**Sync** (`syncBilling(tenant)`), the one writer of the row after
provisioning. It lists the tenant's customer's subscriptions in Stripe and
stores what it finds, so the order events arrive in and replays don't matter.
A tenant with no customer yet has none:

- The current subscription is the newest one that is `active`, `trialing` or
  `past_due`. Store it (`stored`): product, status, period, and whether it
  ends at the period's end.
- Any other live subscription is canceled in Stripe (`replaced`): two
  checkouts raced.
- With no live subscription and the tenant open, write the default plan
  (`reseeded`).
- When the stored product changes: audit event, `plan-changed` email to open
  tenants, analytics event.

**Webhook**, for `checkout.session.completed`, `customer.subscription.created`,
`customer.subscription.updated` and `customer.subscription.deleted`, at
`POST https://api.<domain>/webhooks/stripe` (or the dashboard's host when
there's no API service):

- The signature comes first: `stripe.webhooks.constructEventAsync` on the raw
  body with the `Stripe-Signature` header and the endpoint's secret, which also
  rejects old timestamps. Bad signature → 400; any failure → 500 so Stripe
  retries.
- Find the tenant by the stored customer id, else `metadata.orgId` on the
  subscription, else `client_reference_id` on the session. Unknown tenants are
  ignored.
- Run sync. The event's own payload is never stored.

**Entitlements** from our row only: no row → `pending` (the API answers
`503 setup_pending` with `Retry-After`); a status outside `active`, `trialing`,
`past_due` → `inactive`; otherwise `active`, with the plan's environments,
quota and limits. `past_due` keeps access, so a failed card doesn't break a
customer's production.

## App actions

| Action | Does |
| --- | --- |
| View | Our row, the `listed` plans with a price label, limits and environments, a pending switch, invoices |
| Change plan | Unknown or unlisted products refused. From the default plan: find or create the customer (idempotency key from the tenant id, then a conditional write of its id; a race's loser uses the stored one), then a Checkout Session in `subscription` mode with Managed Payments on, returning to `/billing?checkout=success`. Refused when the row already holds a paid subscription. Between paid plans: update the subscription item's price with `proration_behavior: "create_prorations"` (never `always_invoice`), then sync. To the default plan: `cancel_at_period_end: true`, stored as pending |
| Keep current plan | `cancel_at_period_end: false`, then sync |
| Payment method | A Customer Portal session, opened in a new tab. The API can't set a managed subscription's payment method |
| Invoice | The invoice's PDF URL, only for an invoice of this tenant's customer |
| Reconcile | After checkout, run sync, so the result is the same whether the redirect or the webhook comes first |

With teams, only owners and admins see billing actions. The price label helper
formats fixed monthly or yearly prices in any currency, one-time and free.
Checkout may show the customer another currency (Adaptive Pricing is always
on), so the label says prices are in the plan's currency before tax.

## Setup the user does

These go in the setup checklist (`docs-system.md`), sandbox first, then live:

1. Activate Managed Payments in the Stripe Dashboard's settings and wait for
   the eligibility review.
2. Create the products with their prices, metadata and tax codes
   (`txcd_10103001` for business SaaS; Stripe's eligibility page lists the
   rest).
3. Mint the restricted key and set `STRIPE_SECRET_KEY`.
4. Register the webhook endpoint with the four events and set
   `STRIPE_WEBHOOK_SECRET`.
5. Configure the Customer Portal: payment methods and invoices on, plan
   switching off, since `/billing` owns plan changes.
6. In the Billing settings, cancel a subscription when every payment retry
   has failed, so a card that never recovers ends in the default plan instead
   of an `unpaid` subscription nothing clears.

## Tests

Against a stateful MSW fake of Stripe (`testing.md`), which reads Stripe's
form-encoded request bodies: every call the client makes and its error paths,
metadata parsing as a property test, catalogue rules, idempotent provisioning,
concurrent customer creation, every sync outcome including re-seeding, the
raced checkouts and the closed-tenant rule, events arriving out of order,
signatures, the price label. End to end: upgrade through the mock checkout,
the new plan's limits, scheduling a return and keeping the plan.
