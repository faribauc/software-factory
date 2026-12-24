# The desktop app

The interview picks the shell (Tauri or Electron). The rules are the same for
both; each section says how each shell meets them.

## In the monorepo

```
apps/desktop/
  Tauri:     src/ (the UI)   src-tauri/ (Rust core, tauri.conf.json, capabilities/)
  Electron:  src/main/ (main process)   src/preload/ (the bridge)   src/renderer/ (the UI)
             electron.vite.config.ts   electron-builder.yml
packages/contract/  route schemas shared with the backend (bundled, with a backend)
```

- Scaffold with the shell's CLI, move it to `apps/desktop`, and remove its
  example screens. Tauri: `bun create tauri-app` (React, TypeScript). Electron:
  `bun create @quick-start/electron` (React, TypeScript).
- The UI imports `@<slug>/ui`, its global CSS and its fonts, and the `ui.md`
  import rule covers `apps/desktop/**`. Tauri's UI is a plain Vite app and
  follows `repo.md`'s Vite+ setup. electron-vite builds from its own
  `electron.vite.config.ts`, so `vp test` gets a separate `vite.config.ts` with
  only the `test` block; check once that both run under the root `vite`
  override.
- The UI's dev server runs on port 3005 (for Tauri, set in `vite.config.ts`
  and `devUrl`). Add it to the product config's `LOCAL_PORTS` and to
  `AGENTS.md`.
- The app's name, identifier, URL scheme and backend URL come from
  `packages/config`. Nothing repeats.
- **Tauri:** system features come from the official plugins
  (`@tauri-apps/plugin-*`), called from TypeScript. Write a Rust command only
  for what no plugin covers or what must stay out of the UI (the token, local
  data), and keep each one small, typed, validated and tested.

## Security defaults

Set in the skeleton, never loosened without a decision line in
`docs/architecture.md`.

**Both shells**

- **A content security policy** that allows only the app's own scripts and its
  backend, never a missing, empty or `null` one. Bundled: Tauri's
  `app.security.csp` in `tauri.conf.json`, or the Electron UI's HTML. Hosted:
  the dashboard's own response header, which the hosted-window issue adds
  (with the theme script's hash, `ui.md`).
- **Navigation lock:** the window goes only to the app's own origins, plus the
  auth provider's sign-in pages in a hosted window. Those pages may load but
  never reach the bridge or a capability. Every other `https` link opens in the
  browser, after the core parses it and checks the scheme.
- **Deep links are untrusted input.** Any page or app can open the app's
  scheme. Parse each link with zod, accept a sign-in return only while a
  sign-in this app started is pending and its `state` matches, and never act
  on a link without the user.
- **Tokens stay out of the UI** and live in the OS keychain, never in plain
  files, `localStorage` or Tauri's store plugin (it writes plain JSON). The
  only exception is a provider SDK that runs in the UI by design (Clerk's
  Electron SDK runs in the renderer and reaches its stored token through its
  own preload bridge, guarded only by the navigation lock and the CSP). Using
  one is a decision line in `docs/architecture.md` that says so, agreed in the
  interview.
- **The core's backend client takes a contract route, never a URL.** It joins
  the route to the configured backend URL, refuses absolute or cross-origin
  destinations, and doesn't forward the token on a redirect, so a compromised
  UI can't send the token elsewhere.

**Electron**

- Every window: `contextIsolation: true`, `sandbox: true`,
  `nodeIntegration: false`, `webSecurity` on, `webviewTag: false`. Permission
  checks and requests are denied unless listed, on every session the app
  uses (`setPermissionCheckHandler` and `setPermissionRequestHandler`).
- A bundled UI loads from a custom protocol (`app://<slug>`), never `file://`,
  so its origin can be checked exactly.
- **The bridge:** the preload exposes a few named functions with
  `contextBridge`, never `ipcRenderer` itself. Each main-process handler
  accepts only the main frame of its window at the app's exact origin, checked
  on `event.senderFrame`, validates its input with zod, and returns a `Result`
  (sf-saas `apps.md`).
- Navigation: `will-navigate` and `will-redirect` allow only the listed
  origins, and `setWindowOpenHandler` denies new windows and hands allowed
  links to `shell.openExternal`.
- Fuses flipped at package time: `RunAsNode`, `EnableNodeOptionsEnvironmentVariable`
  and `EnableNodeCliInspectArguments` off; cookie encryption and loading only
  from the ASAR on; ASAR integrity validation on for macOS and Windows, with
  the packaged build checked to launch on each. A test build keeps the inspect
  fuse on for Playwright, and a check proves the release build has it off.
- Tokens: `safeStorage` in the main process. On Linux, when
  `safeStorage.getSelectedStorageBackend()` is `basic_text` (no keyring), keep
  tokens in memory only and ask the user to sign in at each start.

**Tauri**

- One capability file per window, granting only the plugin permissions and
  custom commands it uses, with scopes: file access limited to the app's own
  folders, HTTP limited to the backend's URL. Custom commands are callable from
  every window until `build.rs` lists them with `AppManifest::commands`, so
  list them there. `withGlobalTauri` stays off. No blanket shell or file system
  permission.
- A hosted window's remote capability names the exact app URL and grants no
  file system or shell permission.
- Navigation: `on_navigation` on the window builder refuses other origins and
  hands allowed `https` links to the opener plugin.
- Tokens: the OS keychain through a small Rust core module (the `keyring`
  crate, or a maintained keychain plugin). One Rust command makes requests to
  the backend and attaches the token itself, so the token never reaches the
  UI.

The shell stays on a supported version. Dependabot covers it (npm, and Cargo
for Tauri).

## The two shapes

**Hosted.** The window loads `https://app.<domain>` (the dev server locally).

- The web app detects the desktop bridge and turns on what only the desktop
  can do, and it works the same without it.
- When the host can't be reached, the app shows its own offline screen with a
  retry, never the browser's error page.
- **Sign-in:** the provider's hosted sign-in loads in the window, and the
  session cookie stays in the window's persistent storage. With social sign-in
  (refused in embedded windows), sign in through the system browser, then carry
  the session into the window with a single-use, short-lived code bound to a
  verifier the core made. The code returns on `<slug>://`. The core sends code
  and verifier to a dashboard exchange route in a request body, never a URL,
  log or the UI, and the route answers with the `HttpOnly; Secure` session
  cookie, set in the window's session (Electron: the window loads the route
  with `postData`; Tauri: check the webview's cookie API in the issue, and ask
  if it can't). Never put a session token in a URL.
- A Mac App Store build hides prices and upgrade controls in the hosted app
  (the billing rule in `SKILL.md`).

**Bundled.** The UI ships in the app, built from `packages/ui` screens like the
web apps (`ui.md`).

- With a backend, the core (Electron's main process, Tauri's Rust command)
  calls `apps/api`'s native client routes (sf-saas `native-clients.md`) and
  holds the token. The UI asks the core and never sees the token.
- **Sign-in** opens the provider's hosted sign-in in the system browser with
  PKCE and a `state` value. The return link carries a one-time code that the
  core exchanges for tokens. Read the provider's current desktop or native docs
  first: Clerk has an Electron SDK (the exception above), and WorkOS AuthKit
  supports PKCE for native apps. Refresh tokens rotate on each refresh. In the
  interview, check that the product's provider supports a flow for the chosen
  shell that keeps the token in the core; if not, ask: accept the provider's
  flow as a decision line, or choose the other shape.
- After sign-in, and after a `409 session_required`, the core calls the
  session route and follows its answer (sf-saas `native-clients.md`). A `401`
  refreshes the session once and retries; if that fails, the app signs out. A
  `403 organization_unavailable` signs out with a message. A
  `403 terms_required` opens the terms on the web. A `426` shows "update the
  app" and starts the updater where the build has one, or points to the store
  or the download page.
- Offline data is SQLite, migrated at start and kept per user and tenant, in
  the core: Electron's main process (with Drizzle), or Tauri's Rust core. The
  UI never runs SQL: the core exposes named, validated operations for the
  current account (for Tauri, Rust commands, not the SQL plugin, which would
  accept any query from the UI). Writes made offline replay with their
  `Idempotency-Key`, only for the user and tenant that made them.
- **Signing out clears the account's data:** tokens, cached data, local data
  and the queue.

Both shapes register the URL scheme (`<slug>://`) and allow a single instance.
Electron: macOS delivers links in `open-url`, and Windows and Linux in
`second-instance`. Tauri: the deep-link plugin, with the single-instance plugin
registered in the Rust core.

## Themes and the OS

- Light and dark follow the system until the user picks one with
  `ThemeToggle`. The pick is stored by the app and applied to the window
  (Electron: `nativeTheme.themeSource`; Tauri: the window's theme API), so
  menus and dialogs match the UI.
- Native menus with the platform's standard items (edit, window, help) and
  shortcuts. On macOS the app keeps running when its last window closes.

## Billing

The backend's provider on the web dashboard. An in-app purchase the user chose for the Mac App
Store is built in D2 or D4 and synced into the same entitlements (sf-saas
`billing.md`), as `sf-mobile`'s M5 does. In a directly distributed app, the
upgrade button the user approved opens the web dashboard's `/billing` in the
browser, and the app reads entitlements from the backend. A Mac App Store build
follows the `sf-mobile` billing rules instead.

## Packaging, signing and updates

Each distribution channel gets its own build:

- **Direct download:** macOS `dmg` (plus the update archive), Windows
  installer, Linux `AppImage` and `deb`. Hardened runtime and notarization on
  macOS; Windows signing through Azure Artifact Signing (Tauri:
  `bundle.windows.signCommand`; Electron: `electron-builder.yml`).
- **Mac App Store or Microsoft Store**, when chosen: the store's own packaging
  and updates, with no updater in the build.

Updates, for direct downloads:

- From an `https` feed only, and installed only after the update is verified,
  never an older version than the one running. Tauri: the updater plugin
  checks every update against the public key in `tauri.conf.json` (the private
  key comes from `tauri signer generate`). Electron, per platform: macOS
  checks the code signature of a signed build; Windows checks the publisher
  name set in `electron-builder.yml`; on Linux, unless the issue confirms that
  the current electron-updater verifies a signature there (not only the feed's
  checksum), the app ships no auto-update on Linux.
- Checked at start and every few hours in packaged builds only, downloaded in
  the background, installed on quit.
- Linux: Tauri's updater covers the AppImage. A `deb` install updates through
  a package repository or a new download.

A release workflow builds on a version tag across macOS, Windows and Linux
runners (Tauri: `tauri-apps/tauri-action`), after checking that the tagged
commit is on the default branch. The signing and update-host
secrets live in a GitHub environment that only `v*` tags can use, with the user
as its required reviewer, an approval agents never give. Where the GitHub plan
offers no required reviewers for a private repository, use the gate the
interview agreed instead (for example, the user runs the signing step); never
fall back to repository secrets. The workflow publishes only from a tag the
`sf-release` skill created with the user's go-ahead.

## Tests and proof

- `vp test` covers the app's logic. Electron: every IPC handler, with a fake
  sender, including another frame, another origin and invalid input. Tauri: UI
  code that calls plugins runs against `@tauri-apps/api/mocks`, and each Rust
  command has a `cargo test`. The sf-saas test guards (`testing.md`) apply
  whenever a backend exists.
- The UI's screens are covered by `packages/ui`'s stories.
- End to end, against an unsigned local build, with axe on every window in
  light and dark and selectors that never use translated text. Electron:
  Playwright's `_electron.launch` on the test build. Tauri: WebdriverIO's Tauri
  service, which uses `tauri-driver` on Linux and Windows and its embedded
  provider on macOS (a test-only plugin, never in a release build).
- **Proof:** a script launches the app and saves a screenshot of each changed
  window in light and dark, attached to the pull request.

## Setup checklist phases

The `docs/setup.md` phases for the app, after the backend's own (sf-saas
`docs-system.md`): local tools (Xcode command-line tools on macOS, the Windows
build tools, and Rust for Tauri) · Apple Developer Program, a Developer ID
certificate and a notarization API key · Windows signing (an Azure Artifact
Signing account and profile) · the update host (bucket or public releases), and
the updater key pair for Tauri · the release environment in GitHub with its
secrets and the agreed signing gate · the first signed build on each OS,
installed and updated once where the build has an updater · the download page on
the product's site.
