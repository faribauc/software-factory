# Foundation issues

File them as the sf-saas `issues.md` says: a title that says what the user gets,
a short body with `Depends on #<n>` lines, a spec comment in the `sf-spec`
skill's format, and the `factory` label. Each Definition of done is confirmed
and locked as `sf-spec` says. Context names this skill's references and the
sf-saas ones the builder must read, by absolute path. A `ui` issue's Definition
of done includes a screenshot of the running window in light and dark.

## One order

Build a single list from the modules in the plan, then file it in dependency
order, so each `Depends on` points at an issue that exists:

1. **Backend rows the product doesn't have yet**, from the sf-saas catalogue.
   A hosted app needs the dashboard it loads. A paid bundled app needs the
   minimal web dashboard the `sf-mobile` skill's `issues.md` lists, with row 8
   (`apps/api`). Leave out the rest unless the interview asked for them.
2. **sf-saas row 22, the native client routes**, for a bundled app with a
   backend. Mobile and desktop share it: whichever skill runs first files it,
   and the other depends on it and files only the routes its own app adds.
3. **The D-rows** in the plan.
4. **sf-saas row 21 (deploy) last**, so it covers every service above. With no
   backend, there's no deploy row.

In "add to a product" mode, the product already has its backend rows: file
only what's missing, with dependencies rewritten against the real issue
numbers. When a filed row adds a service (row 8's `apps/api`) to a product
already deployed, file row 21 again for that service, last.

## The catalogue

Include an issue only when its module is in the plan. The skeleton is on
`main`, so the first issue builds on it.

| # | Issue | Module | Depends on | References |
| --- | --- | --- | --- | --- |
| D1 | Desktop shell: the main window, the security defaults (CSP, Tauri capabilities or Electron's sandbox, bridge and fuses), single instance and the URL scheme, native menus, the theme pick synced to the OS, an unsigned local build | core | skeleton | `app.md` |
| D2 | Hosted window: the product's web app in the window, the navigation lock, the dashboard's CSP header, sign-in in the window (and the system-browser handoff with social sign-in), the offline screen, the desktop features the web app turns on, and for a paid product the billing rule per channel (`/billing` from the approved upgrade button in direct builds; no prices or upgrade controls in a Mac App Store build, or the in-app purchase the user chose for it), and delete my account in a Mac App Store build that creates accounts (the `sf-mobile` rule) | hosted | D1, sf-saas 2 (and 7 when it charges, and the account-ending rows for a Mac App Store build) | `app.md`, sf-mobile `SKILL.md`, sf-saas `apps.md`, `auth.md`, `billing.md`, `lifecycle.md` |
| D3 | Bundled UI: the app shell and home from `packages/ui` screens, not-found and error screens | bundled | D1 | `app.md`, sf-saas `ui.md` |
| D4 | Sign-in for the bundled app: the system browser with PKCE and `state`, the return link, tokens in the keychain, refresh, sign out that clears the account's data, the core's client for the backend, completing first-run setup when the session route asks for it, an account screen with delete my account in a Mac App Store build that creates accounts (the `sf-mobile` rule), and for a paid product plan limits from the backend with the billing rule per channel (as D2) | bundled with a backend | D3, sf-saas 22 (and 7 when it charges, and the account-ending rows for a Mac App Store build) | `app.md`, sf-mobile `SKILL.md`, sf-saas `auth.md`, `native-clients.md`, `billing.md`, `lifecycle.md` |
| D5 | Local data: SQLite in the core (Electron's main process with Drizzle, or Tauri's Rust core) behind named, validated operations, migrations at start, kept per user and tenant; with a backend, the offline write queue | bundled, offline or local-only data | D3 (and D4 with a backend) | `app.md`, sf-saas `data.md` |
| D6 | System features from the plan: tray or menu bar, global shortcuts, notifications, start at login | os | D1 | `app.md` |
| D7 | Observability: Sentry and PostHog in the UI and the core through the `packages/observability` scrubber (sf-saas 4, or created here with no backend), consent | core | D1 (and sf-saas 4 with a backend) | `app.md`, sf-saas `observability.md` |
| D8 | End to end: Playwright (Electron) or WebdriverIO's Tauri service against the unsigned local build, axe in light and dark, for every flow the issues above add | core | every D-row above in the plan | `app.md`, sf-saas `testing.md` |
| D9 | Packaging, signing and updates: the build for each channel, the updater and its signature checks, the release workflow and its GitHub environment (not run), and the signing and update phases in `docs/setup.md` | core | every D-row above in the plan | `app.md` |

Risk is `high` for D1, D2, D4, D5 and D9 (security defaults, remote content
with system access, auth, data, signing), with the `security` surface. Later
issues extend D8 with their own flows.
