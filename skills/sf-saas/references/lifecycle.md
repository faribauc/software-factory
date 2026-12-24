# Account lifecycle

The legal pages are in `legal.md`, email in `email.md`.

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
back scheduled: no refunds or proration. It is confirmed by typing the
account's email, and with teams only the owner can close. Then:

1. With Polar, revoke the default subscription and **store the revoked state
   at once**, so reopening before the webhook arrives still seeds a new plan.
   With Stripe the default plan has no subscription to cancel.
2. Revoke every key (`system:account-closed`).
3. Set `closedAt` and enter the retention queue (step 0, due date from
   `RETENTION`).
4. Audit `account.closed`, email `account-closed` with the purge date and a
   sign-in link, send `account_closed` to PostHog, sign out to
   `/signed-out?closed=<purge date>`.

**Reopen:** signing in again runs provisioning, which reactivates the account on
the default plan and leaves the queue. Old keys stay revoked.

**Retention** (`RETENTION` in config): win-backs on days 7, 30 and 60 after
closing, a final notice on day 76 stating the deletion date, the purge on day
90. The days ascend and the purge is last (tested).

- `apps/jobs/retention.ts` runs daily as a Railway cron service, under a
  Sentry cron monitor, so a missed or failed run alerts. It finds due accounts
  (`retentionQueue = 'closed'` and `retentionDueAt <= now`), sends each its
  step's email, or purges it after the last step, and exits when done.
- **Claim, then act:** each step is claimed with an update conditional on the
  current step and the same `closedAt`, so repeated or concurrent runs never
  send twice and a claim from an earlier closing can't touch a later one. A
  failed send releases the claim for the next run; a failed purge stays due; one
  account's failure never stops the others.
- One step per account per run, so an outage never sends three emails in a
  day.
- Win-backs are marketing: skipped for opted-out and disabled accounts. The
  final notice and the purge always happen.
- By hand, from the repo root:
  `bun run --filter @<slug>/jobs retention -- --dry-run` (the default) or
  `-- --apply`; emails go to the log unless `EMAIL_TRANSPORT=resend`; exit 1 if
  a step failed.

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

## Tests

With a fake clock, the real data layer, the log transport and the provider
fakes: each retention step once on its day then the purge, nothing early,
re-runs and concurrent runs send once, opt-out and disabled skip win-backs
only, reopening leaves the queue, failed sends retried, failed purges stay due,
the dry run, the unsubscribe endpoint, the token round trip and tampering. End
to end: export, close and reopen, or delete now.
