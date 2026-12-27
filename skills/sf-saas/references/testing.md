# Testing

Every behaviour ships with its tests in the same commit. Tests never touch the
network, a real provider or a real database, and the guards below make that
structural, not a convention. The kit is built before the first feature.

## Rules

- **No real network.** The shared setup file replaces `fetch` with a guard that
  rejects every non-loopback URL; MSW (`mockHttp()`) sits on top and fails any
  request without a handler. The guard exists because a client that captured
  `fetch` at import once reached the real Polar sandbox past MSW. Provider
  clients use `fetch`, so the same code runs in tests and on the Bun server.
- **No real database.** `freshDb()` gives a migrated libSQL `:memory:`
  database. The Node setup pins `TURSO_DATABASE_URL=:memory:`, blanks the token
  and every provider key, and stops env-file loading, so a developer's
  `.env.local` can't leak in.
- **Temp files stay in the run's sandbox:** a global setup points `TMPDIR` at
  one directory per run and removes it at the end.
- **Every test gets the guards:** list `packages/testing/setup.ts`
  (the Node- and browser-safe fetch guard, with no global `location`
  assumption) in every package's `test.setupFiles`. Append a Node setup
  with the database and environment guards and Node-only imports for every
  Node and happy-dom project, including regular packages.
- **Time is controlled** with `installFakeClock()`, never by sleeping.
- **Coverage gates are part of `vp test`:** Vitest's coverage thresholds in
  each package's `test.coverage` (95% for packages with logic, 90% for apps'
  `server/` and `lib/`; routes, components and real-provider wiring are covered
  end to end). The coverage provider's version must match Vite+'s Vitest. Never
  lower a threshold to pass; add the test. Branch thresholds too, now that
  Vitest measures them.
- **Fakes throw on what they don't implement**, and keep to real behaviour.
- **Selectors never use translated text:** `data-` attributes or roles.

## Layers

| Layer | Tool | Covers |
| --- | --- | --- |
| Unit | `vp test` (Vitest) | Pure logic, next to the code |
| Property | `fast-check` | Quotas under concurrency, escaping, redaction, metadata parsing |
| Data | `freshDb()` | Repositories, tenant scoping, migrations, purge |
| External HTTP | MSW | Provider clients against stateful fakes |
| Components | happy-dom and Testing Library | Focused checks of component behaviour |
| Stories | Storybook's Vitest and Accessibility addons in Chromium | Rendering, interactions and axe in light and dark |
| Security registry | source scan plus generated cases | Every server function guarded and validated; other tenants' ids get 404 |
| End to end | Playwright against **built** apps | Real flows through fake providers |
| Accessibility | `@axe-core/playwright` | No serious or critical WCAG 2.2 AA violation on any page the flows visit, in light and dark |

## Story tests

In each design system's `vite.config.ts`, use `test.projects` with
`extends: true` to inherit the shared setup. Keep ordinary tests in their
own project. Run `vp test` from the design system package, or `vp run -r test`
from the workspace root. Chromium stories contribute to coverage for files
included in the package's coverage gate.

- Register `@storybook/addon-vitest`, `@storybook/addon-a11y` and
  `@storybook/addon-themes` in Storybook. Set `parameters.a11y.test` to
  `"error"` in the preview so axe violations fail `vp test`.
- Create one project per theme, `storybook-light` and `storybook-dark`.
  Give each its own `storybookTest({ initialGlobals: { theme } })` plugin
  from `@storybook/addon-vitest/vitest-plugin`. The preview's
  `withThemeByClassName` applies the same theme as the toolbar. The addon
  discovers the stories and runs their `play` functions.
- Set `browser.enabled: true` and `browser.headless: true` for both, with
  `provider: playwright()` from `vite-plus/test/browser-playwright` and
  `instances: [{ browser: "chromium" }]`. Install `playwright` and match
  `@vitest/browser-playwright` to Vite+'s Vitest (`repo.md`).

Prove the setup once per design system. Lower one story's text contrast
below AA in dark mode only. Run `vp test`, check that axe reports `color-contrast`
only in the dark project, then fix the colour and rerun both.

## The kit (`packages/testing`)

| Export | Does |
| --- | --- |
| `freshDb()` | A new migrated in-memory database |
| `installFakeClock(start)` | Freeze time; `set`, `advance({ days })`; reset after each test |
| `mockHttp(...handlers)` | An MSW server for the file; unhandled requests fail |
| `seedAccount(db, options)` | A tenant with its subscription, and for API products environments and a working key (plaintext returned) |
| `recordingAnalytics()` | Records captures for assertions |
| `createFakeStripe()` | A stateful fake of Stripe: products and prices, customers, Checkout Sessions, subscriptions, Customer Portal sessions, invoices; signed webhook events; forced failures. `createFakePolar()` in its place with Polar |
| `createFakeWorkOS()` | A stateful fake: AuthKit (authorize, code and refresh exchange, RS256 JWKS, logout), organizations, users, memberships; `loginAs(email)` |
| `createFakeResend()` | Records sent emails |
| `serveHandlers(handlers, port)` | Serves MSW handlers over real HTTP, for apps running in another process |
| `request(…)` | A `Request` for server-route and webhook tests |

Each fake lands with the issue that brings its provider, and the kit has its own
tests.

## End to end

`e2e/playwright.config.ts` starts its own processes on ports from 4300:

1. A mock server for the providers (auth and billing on their own ports),
   steered by `/__test/reset`, `/__test/login`, `/__test/make-admin` and
   `/__test/state`.
2. A fresh libSQL file database, migrated.
3. The **built** apps (`vite build`, then the Bun server), pointed at the mocks,
   with env-file loading off and analytics keys empty. The consent suite builds
   and starts its own copies with placeholder keys (`consent.md`).
4. The prerendered site, served by the built `web` server as on Railway
   (directory index, `404.html` with status 404, `.md` as Markdown, brotli
   when the request accepts it).

Each test starts signed out with fresh mocks and a new random user (an
automatic fixture). A `signIn(page, path)` helper visits and accepts the terms
when asked.

**Accessibility in both themes.** Every visited HTML page goes through one
shared helper, `expectAccessible(page)`, never a bare axe call. It runs axe on
the page as loaded (light, Playwright's default), switches the scheme with
`page.emulateMedia({ colorScheme: "dark" })`, waits for `<html>` to carry the
`dark` class, runs axe again, then switches back to light and waits for the
class to go. A failure names the scheme it failed in. The config sets
`reducedMotion: "reduce"`, which turns transitions off (`ui.md`, "Setup"), so
axe never reads a colour halfway between themes. The switch works because a
test starts with no theme pick stored, so the page follows the system
preference (`ui.md`, "Themes"). A test that picks a theme with the toggle
asserts the resulting class itself and doesn't call the helper after the pick.

**Clerk products:** Clerk's hosted components can't be faked like WorkOS.
Keep logic out of components, test the `signedIn` rule with the registry, and
sign in end to end with Clerk's testing tokens against its development
instance, run as a separate CI job with the token in a secret.

## Decisions to record in each product

Why the guards exist, each Dependabot hold-back and why, and any fake that
differed from the real provider and how it now matches.
