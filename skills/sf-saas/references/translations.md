# Translations (when users read more than one language)

General Translation, pinned. Translations are generated at build and never
committed; nothing calls GT at runtime.

## Apps

`gt-tanstack-start` and the `gt` CLI:

- `gtMiddleware` in `start.ts`, `initializeGT` in the router, the root loader
  and `<GTProvider>` in the root route; locales in `gt.config.json`.
- The locale comes from a cookie set by the language selector (a shadcn Select
  on `useLocaleSelector()`), then `Accept-Language`; no `/fr` URLs. Signed in,
  the language belongs to the account: saved on each switch and applied on load.
- Every visible string goes through it: `<T>` around JSX text, `gt("…")` for
  attributes and props, `{name}` variables and ICU plurals instead of
  concatenation. Server messages are tagged with `msg()` where raised and
  translated in the browser. Never translate what users typed or the product
  name.
- `gt translate` runs before `vite build`, so the build needs `GT_PROJECT_ID`
  and `GT_API_KEY` locally, in CI secrets and on Railway.
- Tests and selectors never depend on translated text: use `data-` attributes.
- The auth provider's screens follow the same locale.

## Emails

Templates (`email.md`) stay in our code; never Resend's dashboard templates,
which have no locales and can't be mixed with our own HTML. Translate them with
`gt-node`, GT's library for code outside React:

- Each template's subject and text are tagged with `msg()` and translated with
  `getGT()`, with `{name}` variables and ICU plurals as in the apps. The
  product name, users' own text and links are never translated.
- `sendEmail` takes the recipient's locale: the language saved on the account,
  else the product's default. It renders inside `withGT(locale, …)`, so a
  request and a job send alike; win-backs and final notices from `apps/jobs`
  wrap each send the same way.
- `gt translate` writes `translations/[locale].json`, and
  `initializeGT({ loadTranslations })` reads them. Every service that sends
  email (dashboard, api, jobs) runs `gt translate` in its build and gets the GT
  keys. A missing string falls back to the source text.
- Dates go through `Intl.DateTimeFormat` with the locale (still in UTC).
- Check once that `gt translate` picks up the `msg()` calls in
  `packages/email`; its docs only promise `<T>` and dictionaries. If it
  doesn't, keep each template's text in a JSON file the CLI translates.
