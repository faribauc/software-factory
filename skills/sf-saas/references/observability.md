# Observability (`packages/observability`)

**Sentry** for errors, traces and cron monitors. **PostHog** for product
analytics. Session replay in both tools, in the dashboard, after consent. One shared
scrubber sits in front of both. Everything is off without a DSN or key, which
is the default locally and in tests.

## Rules

- **No personal data or secrets leave.** Every Sentry event goes through
  `scrubSentryEvent`: query strings, cookies and request bodies dropped, only
  the user id kept, sensitive keys, API keys, bearer tokens and emails redacted.
  Analytics properties go through the same `scrub`. `sendDefaultPii: false`
  alone isn't enough: it keeps emails in messages and keys in headers.
- **Analytics never breaks a request.** Server captures are sent once, with a
  short timeout and no retries, and never throw.
- **Events come from a typed catalogue.** Users are identified by the auth
  provider's user id, with the tenant id as the only person property; the
  browser calls `identify()` only after consent. No emails, names or keys in
  properties.
- **DSNs and project keys are public config** (`SENTRY_DSN`, `VITE_SENTRY_DSN`,
  `POSTHOG_KEY`, `VITE_POSTHOG_KEY`), not secrets. A Sentry auth token for
  source maps is a secret.
- **EU regions for every user**, whatever region the app is hosted in: one
  PostHog project on EU Cloud (`/ingest` forwards to `eu.i.posthog.com`) and
  one Sentry organization with EU data storage. Both are chosen when the
  project is created and can't be moved later.

## Entry points

| Import | Runtime | Exports |
| --- | --- | --- |
| `@<slug>/observability` | any | `scrub`, `scrubSentryEvent`, base Sentry options, the event catalogue |
| `…/browser` | browsers | `startBrowserObservability` (once, with the Vite env values and the consent state from `start-kit` passed in), `identify(userId, tenantId)`, `resetIdentity()` (which does nothing unless PostHog is loaded and consent is `granted`; it then runs `posthog.reset()` and `posthog.opt_in_capturing({ captureEventName: false })`, so a sign-out sends no `$opt_in`) |
| `…/server` | Bun servers and jobs | `initServerObservability`, `captureException`, `withCronMonitor(slug, crontab, job)`, `createServerAnalytics` |

- A same-origin `/ingest` proxy route, in each app that runs PostHog, forwards
  to it so ad blockers don't drop events. It forwards a request only when its
  `consent` cookie reads `granted`, and answers any other with 204. So nothing
  reaches PostHog without consent, even from a tab that hasn't yet learned of
  a Decline. It forwards no `Cookie` or `Authorization` header.
- `withCronMonitor` sends in-progress, then ok or error check-ins, so a missed
  or failed scheduled run alerts.
- Releases are named `<app>@<commit>` from `RAILWAY_GIT_COMMIT_SHA`.
- Source maps are left out at launch (minified browser traces). When needed:
  `build.sourcemap: "hidden"`, an upload step with the auth token, and `*.map`
  kept off the public host.

## Consent (browser apps)

This applies `consent.md`, which holds the rules. PostHog's behaviour below was
checked against the source of `posthog-js` 1.458.9 (`consent.js` and `reset`,
`opt_out_capturing` in `posthog-core.js`) on 2026-12-12. The builder
checks it again against the installed version before writing the wiring, and
at each `posthog-js` upgrade.

- **Dashboard.**
  - PostHog isn't in the initial bundle. A dynamic `import()` of `posthog-js`
    runs only on `granted`, and `posthog.init` only if consent is still
    `granted` when the import resolves; a later `granted` then tries again.
    Once initialised, it isn't initialised again in that page. It is
    initialised with:
    - `opt_out_capturing_by_default: true`,
      `opt_out_persistence_by_default: true` and
      `disable_session_recording: true`, and no cookieless mode;
    - `advanced_disable_feature_flags: true`, since no product flag comes
      from PostHog and `reset()` otherwise ends with a flags request. Not
      `advanced_disable_flags`, which also stops the remote config replay
      needs.

    Replay masks all text and every input
    (`session_recording: { maskAllInputs: true, maskTextSelector: "*" }`),
    not only inputs.
  - Sentry starts with no replay integration, but with
    `replaysSessionSampleRate` and `replaysOnErrorSampleRate` set in
    `Sentry.init`, since a replay integration added later reads them there.
  - Replay payloads go through `scrub` too, since they skip `beforeSend`:
    Sentry's `beforeAddRecordingEvent` and PostHog's
    `maskCapturedNetworkRequestFn` drop query strings and redact tokens in
    recorded URLs and requests. A Sentry event processor also drops
    every `replay_event` unless the `consent` cookie reads `granted`:
    Sentry's replay doesn't pass through `/ingest`, and its `stop()` sends
    what it had buffered. Console capture is turned off in both:
    PostHog's `enable_recording_console_log: false`, and
    `beforeAddRecordingEvent` drops Sentry's console events.
  - **No answer or `denied`:** PostHog isn't loaded: none of its code
    downloads, nothing is stored and nothing is sent, so these visitors aren't
    counted (an accepted gap). Sentry errors still report.
  - **On `granted`** (on Accept, and on every page load where it's stored):
    load PostHog, then `posthog.opt_in_capturing()`, which sends no second
    `$opt_in` when PostHog already holds the grant,
    `posthog.startSessionRecording()`,
    `identify(userId, tenantId)`, then a dynamic `import()` of Sentry's
    `replayIntegration`, passed to `Sentry.addIntegration` only if consent is
    still `granted` when the import resolves (or `Sentry.getReplay()?.start()`
    when it's already added). Sentry's default replay masking (all text and
    media) stays on.
  - **On withdrawal** (a Decline once PostHog has loaded in this page):
    `posthog.stopSessionRecording()`, `posthog.opt_out_capturing()`, then
    `posthog.reset(true)` for a new anonymous and device id, and
    `Sentry.getReplay()?.stop()`. They run once the `denied` cookie is
    written, so the `/ingest` proxy drops what PostHog still flushes from
    before the opt-out. `reset()` clears
    PostHog's own record of the choice, and the gate's cleanup deletes it
    too. With the two `by_default` options PostHog then counts as opted out,
    so it stays silent for the rest of the page. After a Decline that arrives
    while PostHog is still importing, PostHog is never initialised.
- **Marketing site:** the same gate, banner and PostHog wiring as the
  dashboard, but never session replay in either tool or `identify()`. Sentry errors report as
  in the dashboard.
- **Admin app:** Sentry errors only.
- **Registry entries** (`consent.md`): PostHog's `ph_*` cookie,
  `localStorage` and `sessionStorage` keys, its own record of the choice
  (`__ph_opt_in_out_*`, with its `_out_at` companion) and Sentry's
  `sentryReplay*` `sessionStorage` key, all analytics.

## Starter events

`account_created`, `account_reactivated`, `account_closed`, `terms_accepted`,
`plan_changed`, plus `environment_created`, `api_key_created` and
`first_api_call` for API products. `first_api_call` is sent once per tenant,
guarded by a stored timestamp, so the hot path never calls PostHog after that.
Add the product's own activation events.

## Tests

Scrubbing with property tests (keys and emails never survive); Sentry through an
in-memory transport (scrubbed events, release, cron check-ins); the no-DSN path;
PostHog through an injected `fetch` (sent once, never throws). The consent
wiring through injected PostHog and Sentry fakes: each state calls the
functions listed under Consent, and nothing else; PostHog's loader is never
called before `granted`, and a Decline during the import leaves PostHog
uninitialised. The storage test in
`consent.md` covers the browser end to end.
