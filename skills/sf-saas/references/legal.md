# Legal pages

Public `/privacy` and `/terms` on the site (or the dashboard when there's no
site), plus `/data-deletion` for consumer products (`lifecycle.md`, "Delete
now"). OAuth providers (Google's consent screen, Meta's app settings) need
these URLs before a public launch.

- A version (business products, for the terms gate), and each page's
  effective and last-updated dates, in `LEGAL` (`repo.md`); change them
  whenever the text changes.
- Each page has its own tab title.
- The copy is the user's: write placeholders marked as such, except the
  operator's details, which come from the decisions doc's "Operator" line
  (`interview.md`, round 5).

## The privacy policy

Every policy covers the baseline below, which names no law on purpose and
stays broad, so it holds up even where the privacy law check
(`privacy-law-check.md`) missed something. The decisions doc's "Privacy laws"
line lists what each law the check found adds.

1. **Language.** Clear and simple: headings that answer the reader's questions
   ("What do we collect?"), short sections, no jargon.
2. **Operated by.** "<Product> is operated by <legal name>", with its address,
   the privacy contact email, and the title and contact of the person
   responsible for protecting personal information, from the "Operator" line.
3. **Dates.** The effective date and the date of the last update, from `LEGAL`.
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
   is based in, the transfer safeguard an applicable law calls for (a
   certification or contract clauses) with where to get a copy of it, and a
   retention link: the page where the provider says how long it keeps the data
   the product sends it (a retention page, its documentation or its data
   processing agreement; its privacy policy only when that covers this data).
   Starting rows:

   | Processor | Role | Receives | Where |
   | --- | --- | --- | --- |
   | WorkOS or Clerk (the one chosen) | Sign-in | Email, name, sign-in method, sessions | US-based company |
   | Railway | Hosting | Everything the apps process; request logs with IP addresses | The region in the decisions doc (US East by default) |
   | Turso | Database | All account and product data, and backups | The location paired with that region (`deploy-railway.md`) |
   | Resend | Email delivery | Email address, name, message content | US-based company |
   | Sentry | Error monitoring | Scrubbed errors and traces with the user id; masked session replay after consent | EU storage, US company |
   | PostHog | Product analytics | Server-side events with the user and tenant ids; after consent, browser events, identification and masked session replay | EU storage, US company |

   Define each retention link once in the page, as one constant the table and
   item 9 both read. Where these references don't give a company's country or
   storage location, write a placeholder, never a guess; the same goes for a
   retention link that wasn't opened and checked while writing the policy.

   Recipients that act as their own controller get a separate list, each with
   what it receives, why, its country, a link to its own privacy policy, and
   its retention link when that is a different page. The billing provider, as
   merchant of record, goes there: billing details, payment, country and tax
   details. With Stripe Managed Payments name the entity its service terms
   give on the day (Stripe's affiliate Sold through Link, LLC in December
   2026); Polar is a US-based company. Whether it is its own controller or a
   processor is for the user or counsel to confirm, and the list says so until
   then.
7. **Where data is stored.** The countries and regions, stated plainly. If none
   of them is in the operator's own jurisdiction, say that plainly too.
8. **Who has access.** The categories of staff with access, as a placeholder:
   the founder, support, operators in the admin app.
9. **Retention.** The product's own periods are stated plainly, one per kind
   of data, with the day counts from `RETENTION`, never only "as long as
   necessary":
   - account and product data: until deletion, or the purge day;
   - for retention products, the win-back and final-notice days after
     closing.

   What a provider keeps (backups, logs, error and analytics data, the billing
   provider's records) is never quoted as a figure, nor given a placeholder for
   one: it follows the provider's terms and plan and can change without the
   policy changing. One entry gives every retention link from item 6 (both
   lists), along the lines of: "What our providers keep, including backups,
   logs, error and analytics data, and billing records: each deletes it under
   its own retention policy (Turso, Sentry, PostHog, Stripe, …)".
10. **Rights.** Access, correction, deletion, restriction, objection (including
    to marketing) and portability, plus any right the check adds. How to use
    them: the export on `/account` (the copy in a structured, commonly used
    format: JSON), delete now or close, unsubscribe, and the privacy contact for
    the rest.
11. **Tracking.** Functions that can identify, locate or profile a person
    from the device (browser analytics, `identify()` in the browser, session
    replay) are off by default. They turn on only through **Accept** on the
    banner, and "Privacy choices" turns them off as easily (`consent.md`).
    Session replay is masked. If the analytics tool derives a location from
    the IP address, the policy says so: leave a placeholder telling the user
    to check PostHog's GeoIP setting.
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
18. **Law-specific items.** Every item the "Privacy laws" line adds.

## The operator's work (not code)

The policy rests on each of these. They go in `docs/roadmap.md` as a
pre-launch list:

- the work the privacy law check found;
- whether the billing provider is a processor or its own controller,
  confirmed;
- for consumer products, how the notice of policy changes goes out;
- for business products, how the subprocessor notice goes out.

Signing each processor's data processing agreement is already a setup step
(`docs-system.md`).
