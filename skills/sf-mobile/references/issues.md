# Foundation issues

File them as the sf-saas `issues.md` says: a title that says what the user gets,
a short body with `Depends on #<n>` lines, a spec comment in the `sf-spec`
skill's format, and the `factory` label. Each Definition of done is confirmed
and locked as `sf-spec` says. Context names this skill's references and the
sf-saas ones the builder must read, by absolute path. A `ui` issue's Definition
of done includes its screens' stories and a simulator screenshot in light and
dark.

## One order

Build a single list from the modules in the plan, then file it in dependency
order, so each `Depends on` points at an issue that exists:

1. **Backend rows the product doesn't have yet**, from the sf-saas catalogue.
   A paid app's minimal web dashboard is rows 1 (data), 2 (sign-in and the
   tenant boundary, dashboard `/account` only), 4 (observability, for the
   shared scrubber), 5 (email), 6 (legal), 7 (billing with `/billing`), 8 (the
   `apps/api` service), the account-ending rows (16, or 17 with 18) and 20
   (the end-to-end suite). Leave out the rest unless the interview asked for
   them.
2. **sf-saas row 22, the native client routes**, for an app with a backend,
   once per product. Mobile and desktop share it: whichever skill runs first
   files it, and the other depends on it and files only the routes its own app
   adds.
3. **The M-rows** in the plan.
4. **sf-saas row 21 (deploy) last**, so it covers `apps/api` and every service
   above. With no backend, there's no deploy row.

In "add to a product" mode, the product already has its backend rows: file
only what's missing, with dependencies rewritten against the real issue
numbers. When a filed row adds a service (row 8's `apps/api`) to a product
already deployed, file row 21 again for that service, last.

## The catalogue

Include an issue only when its module is in the plan. The skeleton is on
`main`, so the first issue builds on it.

| # | Issue | Module | Depends on | References |
| --- | --- | --- | --- | --- |
| M1 | App shell: Expo Router layout and tabs, the home screen, not found and error screens, the theme pick, the `ui-native` package wired in | core | skeleton | `app.md`, sf-saas `ui.md` |
| M2 | Local data: `expo-sqlite` with Drizzle, migrations at start, the in-memory test database | offline or no backend | M1 | `app.md`, sf-saas `data.md` |
| M3 | Sign-in in the app: the provider's flow, tokens in secure storage, refresh, sign out that clears the device, completing first-run setup when the session route asks for it, deep-link checks, Sign in with Apple when social sign-in is on, the typed client with TanStack Query | backend | M1, sf-saas 22 | `app.md`, sf-saas `auth.md`, `native-clients.md` |
| M4 | Account in the app: profile, sign out, delete my account as the rule in `SKILL.md` says (with the user's answer for close-then-purge products in its Definition of done), the public deletion-request page Google Play needs, the terms gate on the web | backend | M3, sf-saas 6 and the account-ending rows | `SKILL.md`, `app.md`, sf-saas `lifecycle.md` |
| M5 | Entitlements in the app: plan limits read from the backend, and the store decision from `SKILL.md`: the neutral "not in your plan" message with no prices or links, or the in-app purchase the user chose for that store | billing | M3, sf-saas 7 | `SKILL.md`, `app.md`, sf-saas `billing.md` |
| M6 | Offline queue: persisted query cache, queued writes with idempotency keys, kept per user and tenant | offline with a backend | M2, M3 | `app.md`, sf-saas `native-clients.md` |
| M7 | Observability: Sentry and PostHog in the app through the `packages/observability` scrubber (sf-saas 4, or created here with no backend), consent | core | M1 (and sf-saas 4 with a backend) | `app.md`, sf-saas `observability.md` |
| M8 | Push notifications: permission at the right moment, token registration for the user, removal on sign-out, sending from the backend | push | M3 | `app.md` |
| M9 | Translations: the device language, a language setting, and the backend's language codes when it has them | i18n | M1 | `app.md` |
| M10 | End to end: Maestro flows on a development build, for every flow the issues above add | core | every M-row above in the plan | `app.md` |
| M11 | Store readiness: `eas.json` profiles and channels, app identities, purpose strings, the privacy manifest, the privacy policy URL and store privacy disclosures, icons and splash, and the store phases in `docs/setup.md` | core | every M-row above in the plan | `app.md` |

Risk is `high` for M3 to M6 (auth, billing, data, deletion), with the
`security` surface. Later issues extend M10 with their own flows. The app's
first feature is filed by the user through `/sf-spec` once the foundation it
needs is in.
