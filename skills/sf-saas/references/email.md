# Email (`packages/email`, Resend)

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
  one; the endpoint is in `lifecycle.md`) and RFC 8058 one-click headers
  (`List-Unsubscribe`, `List-Unsubscribe-Post`). Transactional emails carry
  neither.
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
- More than one language: `translations.md`, "Emails".

## Tests

Every template renders, in every locale when there's more than one; marketing
and transactional headers; escaping as a property test.
