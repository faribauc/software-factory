# Account lifecycle, legal pages and email

## Legal pages

Public `/privacy` and `/terms` on the site (or the dashboard when there's no
site), plus `/data-deletion` for consumer products. OAuth providers (Google's
consent screen, Meta's app settings) need these URLs before a public launch.

- A version (business products, for the terms gate), and each page's
  effective and last-updated dates, in `LEGAL` (`repo.md`); change them
  whenever the text changes.
- Each page has its own tab title.
- The copy is the user's: write placeholders marked as such. The operator's
  details are the exception: they come from the decisions doc's "Operator"
  line (`interview.md`, round 5).

### The privacy policy

Every policy covers the baseline below, which names no law on purpose. The
privacy law check in the interview (`interview.md`, "The privacy law check")
finds the laws that apply to the product, and the decisions doc's
"Privacy laws" line lists what each adds. The baseline stays broad, so a
policy holds up even where the check missed something.

1. **Language.** Write in clear and simple language: headings that answer the
   reader's questions ("What do we collect?"), short sections, no jargon.
2. **Operated by.** "<Product> is operated by <legal name>", with its address,
   the privacy contact email, and the title and contact of the
   person responsible for protecting personal information, all from the
   decisions doc's "Operator" line.
3. **Dates.** The effective date and the date of the last update, from `LEGAL`
   in config.
4. **What, how and why.** What is collected, by category (account, product
   data, billing, usage and device, support emails); how it is collected
   (sign-up, the apps, the API for API products, cookies and browser storage,
   support emails); and each purpose with its legal basis. Where the basis is a
   legitimate interest, name the interest. A starting table, marked
   "suggested; the user or counsel confirms":

   | Purpose | Suggested legal basis |
   | --- | --- |
   | Running the account, billing, account emails | Contract |
   | Security, abuse protection, the audit trail, error monitoring | Legitimate interest: keeping the service secure and working |
   | Server-side events | Legitimate interest: improving the product |
   | Browser analytics, browser identification, session replay | Consent |
   | Win-back emails, and keeping a closed account until the purge (business products) | Legitimate interest: winning former customers back, and letting them reopen |

5. **Required or optional.** What is required and what happens without it: no
   account without an email, no paid plan without billing details. Browser
   analytics is optional, and declining it changes nothing in the product.
6. **Processors, by name.** A table of every processor the product uses: its
   name, role, what it receives, where it stores data, the country the company
   is based in, and the transfer safeguard an applicable law calls for (a
   certification or contract clauses), with where to get a copy of it.
   Starting rows:

   | Processor | Role | Receives | Where |
   | --- | --- | --- | --- |
   | WorkOS or Clerk (the one chosen) | Sign-in | Email, name, sign-in method, sessions | US-based company |
   | Railway | Hosting | Everything the apps process; request logs with IP addresses | The region in the decisions doc (US East by default) |
   | Turso | Database | All account and product data, and backups | The location paired with that region (`deploy-railway.md`) |
   | Resend | Email delivery | Email address, name, message content | US-based company |
   | Sentry | Error monitoring | Scrubbed errors and traces with the user id; masked session replay after consent | EU storage, US company |
   | PostHog | Product analytics | Server-side events with the user and tenant ids; after consent, browser events, identification and masked session replay | EU storage, US company |

   Each row also gives its transfer safeguard and where to get a copy, and a
   retention link: the page where the provider says how long it keeps the data
   the product sends it (a retention page, its documentation or its data
   processing agreement; its privacy policy only when that covers this data).
   Define each link once in the page, as one constant the table and item 9
   both read. Where these references don't give a company's country or storage
   location, write a placeholder, never a guess; the same goes for a retention
   link that wasn't opened and checked while writing the policy.

   Recipients that act as their own controller get a separate list, each with
   what it receives, why, its country, a link to its own privacy policy, and
   its retention link as above when that is a different page.
   The billing provider, as merchant of record, goes there: billing details,
   payment, country and tax details. With Stripe Managed Payments name the
   entity its service terms give on the day (Stripe's affiliate Sold through
   Link, LLC in December 2026); Polar is a US-based company. Whether it is its
   own controller or a processor is for the user or counsel to confirm, and
   the list says so until then.
7. **Where data is stored.** The countries and regions, stated plainly. If none
   of them is in the operator's own jurisdiction, say that plainly too.
8. **Who has access.** The categories of staff with access, as a placeholder:
   the founder, support, operators in the admin app.
9. **Retention.** The product's own periods are stated plainly, one per kind
   of data, with the day counts from `RETENTION`, never only "as long as
   necessary":
   - account and product data: until deletion, or the purge day in `RETENTION`;
   - for retention products, the win-back and final-notice days after
     closing, from `RETENTION`.

   What a provider keeps (backups, logs, error and analytics data, the billing
   provider's records) is never quoted as a figure, nor given a placeholder for
   one, since it follows the provider's terms and plan and can change without
   the policy changing. One entry gives every retention link from item 6
   (both lists), along the lines of: "What our providers keep, including
   backups, logs, error and analytics data, and billing records: each deletes
   it under its own retention policy (Turso, Sentry, PostHog, Stripe, …)".
10. **Rights.** Access, correction, deletion, restriction, objection (including
    to marketing) and portability, plus any right the check adds. How to use
    them: the export on `/account` (the copy in a structured, commonly used
    format: JSON), delete now or close, unsubscribe, and the privacy contact for
    the rest.
11. **Tracking.** Functions that can identify, locate or profile a person
    from the device (browser analytics, `identify()` in the browser, session
    replay) are off by default.
    They turn on only through **Accept** on the banner, and "Privacy choices"
    turns them off as easily (`consent.md`). Session replay is masked. If the
    analytics tool derives a location from the IP address, the policy says so:
    leave a placeholder telling the user to check PostHog's GeoIP setting.
12. **Automated decisions.** None. A product that adds a decision made by
    automated processing alone updates the policy, and tells the person no
    later than when it tells them the decision.
13. **Complaints.** To the operator through the privacy contact first, then to
    each regulator the check names, with its link.
14. **Cookie table.** Rendered from the storage registry (`consent.md`): the
    purpose, category, area, lifetime and provider of each entry, never the
    raw key name. The provider is "us" or the processor's name as the policy
    gives it.
15. **Security.** An optional short paragraph on the measures taken, in
    general terms, with no configuration details.
16. **Changes.** The dates change. Business products bump the privacy version
    the terms gate reads, so it re-prompts (`auth.md`); consumer products show
    a notice at the next sign-in or send it by email, as the user's copy says.
17. **Business products: subprocessors.** The processor table is the
    subprocessor list, and the terms or the data processing agreement authorise
    it. Customers are told before a subprocessor is added or replaced, with
    time to object. How the notice goes is the user's call.
18. **Law-specific items.** Every item the decisions doc's "Privacy laws" line
    adds.

### The operator's work (not code)

The policy rests on each of these. They go in `docs/roadmap.md` as a
pre-launch list:

- the work the privacy law check found (`interview.md`);
- whether the billing provider is a processor or its own controller, confirmed;
- for consumer products, how the notice of policy changes goes out;
- for business products, how the subprocessor notice goes out.

Signing each processor's data processing agreement is already a setup step
(`docs-system.md`).

## Export

`exportData` returns everything stored about the account as a JSON download:
user, account (status, terms, opt-outs), the product's data, keys as views
(never hashes or plaintexts), the subscription summary, usage and the audit
trail. It records a `data.exported` audit event.

## How an account ends (asked)

### Delete now (consumer products)

**Delete my account** on `/data-deletion`, signed in, says which account it
deletes and asks for confirmation. It then:

1. cancels the billing provider's subscription and deletes its customer, if
   any;
2. deletes every row for the tenant in one batch;
3. deletes the auth provider's user.

Data goes before the provider user, so a failed provider call can be retried
and never leaves data nobody can reach.

### Close, then purge (business products)

**Close** is refused (`409`) while a non-default plan runs, even with a switch
back scheduled: no refunds or proration. Otherwise:

1. With Polar, revoke the default subscription and **store the revoked state
   at once**, so reopening before the webhook arrives still seeds a new plan.
   With Stripe the default plan has no subscription to cancel.
2. Revoke every key (`system:account-closed`).
3. Set `closedAt` and enter the retention queue (step 0, due date from
   `RETENTION`).
4. Audit `account.closed`, email `account-closed` with the purge date and a
   sign-in link, send `account_closed` to PostHog, sign out to
   `/signed-out?closed=<purge date>`.

Confirmation by typing the account's email. With teams, only the owner can
close.

**Reopen:** signing in again runs provisioning, which reactivates the account on
the default plan and leaves the queue. Old keys stay revoked.

**Retention** (`RETENTION` in config): win-backs on days 7, 30 and 60 after
closing, a final notice on day 76 stating the deletion date, the purge on day
90. The days ascend and the purge is last (tested).

- `apps/jobs/retention.ts` runs daily as a Railway cron service. It finds due
  accounts (`retentionQueue = 'closed'` and `retentionDueAt <= now`) and per
  account sends the step's email, or purges after the last step. It exits when
  done.
- **Claim, then act:** each step is claimed with an update conditional on the
  current step and the same `closedAt`, so repeated or concurrent runs never
  send twice and a claim from an earlier closing can't touch a later one. A
  failed send releases the claim for the next run; a failed purge stays due; one
  account's failure never stops the others.
- One step per account per run, so an outage never sends three emails in a
  day.
- Win-backs are marketing: skipped for opted-out and disabled accounts. The
  final notice and the purge always happen.
- It runs under a Sentry cron monitor, so a missed or failed run alerts.
- By hand, from the repo root:
  `bun run --filter @<slug>/jobs retention -- --dry-run` (the default) or
  `-- --apply`;
  emails go to the log unless `EMAIL_TRANSPORT=resend`; exit 1 if a step
  failed.

**Purge** (`purgeOrganization`), used by the job and by WorkOS's
`organization.deleted` webhook:

1. Cancel the billing provider's subscription if active, then delete its
   customer.
2. Delete the auth provider's organization, then the user **unless they still
   belong to another organization** (an operator keeps admin access).
3. Delete every row for the tenant (`data.md`).
4. Log one line with the tenant id and counts, no personal data.

Providers go first so a retry still finds their ids; every step accepts
"already gone".

**Unsubscribe:** `GET` and `POST /unsubscribe?token=…` on the API service (or
the dashboard). The token is `<base64url tenantId>.<HMAC-SHA256>` signed with
`EMAIL_UNSUBSCRIBE_SECRET`, compared in constant time. `GET` only shows a
confirmation button, because link scanners prefetch links; `POST`, from the
button or a mail client's one-click, sets `emailOptOut`. A bad token is 400, an
already purged account a quiet 200. The token never signs anyone in: signing in
to a closed account would reopen it.

## Email (`packages/email`, Resend)

We send account emails. The auth provider sends auth emails, and the billing
provider sends receipts, invoices and failed-payment emails; never duplicate
theirs.

- `sendEmail(transport, to, template, data, { unsubscribeUrl })` renders,
  escapes every dynamic value and adds headers.
- Templates are typed functions (data checked at compile time, escaping in one
  place) on one accessible single-column layout with HTML and plain text, and a
  footer with the product name and support address. Dates written as
  "1 March 2026" in UTC.
- **Marketing emails must carry an unsubscribe link** (rendering throws without
  one) and RFC 8058 one-click headers (`List-Unsubscribe`,
  `List-Unsubscribe-Post`). Transactional emails carry neither.
- **Nothing is sent unless `EMAIL_TRANSPORT=resend`.** Otherwise a log
  transport prints messages and keeps them for assertions.
- The Resend transport is a small `fetch` call to its HTTP API with
  `RESEND_API_KEY`, so MSW can intercept it in tests.
- No secrets, keys or tokens in bodies, except the signed unsubscribe link.
- Starter templates: `welcome`, `plan-changed`, `quota-warning` (API products),
  `account-closed`, `account-reactivated`, `winback` (marketing),
  `final-notice` (retention products).
- Sending domain: a subdomain such as `mail.<domain>` with the SPF, DKIM and
  DMARC records Resend shows, and a mailbox for DMARC reports.

### Translated emails (when users read more than one language)

Templates stay in our code; never Resend's dashboard templates, which have no
locales and can't be mixed with our own HTML. Translate them with `gt-node`,
GT's library for code outside React:

- Each template's subject and text are tagged with `msg()` and translated with
  `getGT()`, with `{name}` variables and ICU plurals like the apps (`apps.md`).
  The product name, users' own text and links are never translated.
- `sendEmail` takes the recipient's locale: the language saved on the account,
  else the product's default. It renders inside `withGT(locale, …)`, so a
  request and a job send alike; win-backs and final notices from `apps/jobs`
  wrap each send the same way.
- Translations come from the build, as in the apps: `gt translate` writes
  `translations/[locale].json`, and `initializeGT({ loadTranslations })` reads
  them, so sending never calls GT. Every service that sends email (dashboard,
  api, jobs) runs `gt translate` in its build and gets the GT keys. A missing
  string falls back to the source text.
- Dates go through `Intl.DateTimeFormat` with the locale (still in UTC).
- Check once that `gt translate` picks up the `msg()` calls in
  `packages/email`; its docs only promise `<T>` and dictionaries. If it
  doesn't, keep each template's text in a JSON file the CLI translates.

## Tests

With a fake clock, the real data layer, the log transport and the provider
fakes: each retention step once on its day then the purge, nothing early,
re-runs and concurrent runs send once, opt-out and disabled skip win-backs
only, reopening leaves the queue, failed sends retried, failed purges stay due,
the dry run, the unsubscribe endpoint. Every template renders, in every
locale when there's more than one; marketing and transactional headers;
escaping as a property test; the token round trip and tampering. End to end: export, close and reopen, or delete now.
