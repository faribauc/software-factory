# The interview

Ask as the sf-saas skill does: rounds of three or four questions, each naming
what's decided, the default, the strongest alternative and when it wins, with
your recommendation first. In "add to a product" mode, skip what the product
already decided (name, brand, auth provider, plans).

## Product rounds

**Round 1: the app**

1. In a paragraph: who it's for, what they do with it, what success looks like.
2. What it must do that a browser can't (`SKILL.md`). If the answer is
   nothing, recommend an installable web app, and stop only if the user
   agrees.
3. Name, slug, the app identifier (reverse domain, `com.<domain>.<slug>` by
   default), the URL scheme for deep links (`<slug>://`), and the GitHub owner
   for the private repository.
4. Languages the users read.

**Round 2: the look**

1. The brand personality, references and anti-references, as in sf-saas
   round 2. In "add to a product" mode, the product's brand stands.
2. How native it should feel: the OS's own menus, title bar and shortcuts
   around the product's UI (recommended), or a custom title bar.

**Round 3: the shape**

1. Platforms: macOS, Windows and Linux, or fewer to start?
2. **Hosted or bundled.** *Hosted:* the window loads the product's web app
   (`app.<domain>`), and the desktop app adds only what the web can't do. It
   ships web changes without a new build, but needs the network. *Bundled:*
   the UI ships inside the app, built from `packages/ui`. It works offline but
   every UI change is a release. Recommend hosted when an sf-saas web app
   exists and offline doesn't matter, bundled otherwise.
3. Does it need a backend? Yes when it has accounts, syncs across devices,
   shares between users or charges. A hosted app always has one.
4. The system features it uses: tray or menu bar, global shortcuts, files and
   folders, notifications, starting at login, background work, local hardware.

**Round 4: the shell.** Always asked; there's no default. Lay out both with
this round's answers applied, then recommend one:

- **Tauri 2:** installers of a few MB, low memory, and each window gets only
  the permissions it's granted. The code is TypeScript as long as the official
  plugins cover the system features from round 3; anything they don't is a Rust
  command, and so is anything that must stay out of the UI (the token, local
  data). Builds need the Rust toolchain. The UI runs in the OS's own engine:
  WebKit on macOS and Linux, WebView2 (Chromium) on Windows. Storybook and
  browser checks therefore don't prove how the app looks on macOS and Linux.
  Agents drive it through WebdriverIO's Tauri service, which on macOS needs a
  test-only plugin in the build.
- **Electron:** the same Chromium on every OS, so the app looks like Storybook
  and the web app. Playwright drives it on every OS, from a test build. Custom
  system code is TypeScript. The cost: installers of 100 MB or more and higher
  memory use.

Lean to Tauri when size, memory or battery matter (a tray utility, an
always-running helper) and the plugins cover the features. Lean to Electron
when the app needs system code no plugin covers, or a complex UI must match the
web exactly.

**Round 5: distribution and money**

1. **Direct download** from the product's site, with its own updates
   (recommended: no store fee, no review), or the Mac App Store or Microsoft
   Store as well.
2. Does it charge? Billing runs on the web dashboard (sf-saas `billing.md`). For a directly
   distributed app, may it show an upgrade button that opens `/billing` in the
   browser? Recommend yes; no store rule forbids it. An app in the Mac App
   Store follows the `sf-mobile` billing rules instead.
3. For every build the workflow signs, how signing is gated: a GitHub environment with the
   user as required reviewer, if the GitHub plan offers it for a private
   repository; otherwise another gate the user agrees (for example, the user
   runs the signing step).

**Round 6: accounts and legal**, only with a backend: as sf-saas round 5.

**Round 7: the stack**, only for rows below the answers put in doubt.

## The stack table

| Decision | Default | Alternatives | Switch when |
| --- | --- | --- | --- |
| Shell | Asked in round 4 | — | — |
| Scaffold and build | Tauri: `bun create tauri-app` (React, TypeScript). Electron: electron-vite (`bun create @quick-start/electron`) with electron-builder for packages, signing and updates | Electron Forge with its Vite plugin (the Electron project's own tool) | Forge's Vite plugin leaves experimental status |
| Shape | Hosted when an sf-saas web app exists and offline doesn't matter; bundled otherwise | — | Asked |
| UI | `packages/ui` as it is | — | Never |
| Data, bundled | The backend through `apps/api` native client routes (sf-saas `native-clients.md`); SQLite in the core for offline or local-only data (Drizzle in Electron's main process, Rust in Tauri) | — | Never by default |
| Sign-in | The system browser, returning through the app's URL scheme, with PKCE | Sign-in inside the window | The provider supports it inside the window and there's no social sign-in, which Google and others refuse in embedded windows |
| Updates | Tauri: the updater plugin with a static manifest. Electron: electron-updater from a static host. Both from a public repository's releases or an S3-compatible bucket | update.electronjs.org (Electron) | The repository is public and the app needs no update host of its own |
| Signing | macOS: a Developer ID certificate and notarization. Windows: Azure Artifact Signing. Linux: AppImage and `.deb`, unsigned | An EV certificate for Windows | Azure Artifact Signing isn't available to the publisher |
| Errors and analytics | Sentry and PostHog in the UI through the backend's scrubber; Sentry in the main process (Electron) or in the Rust core when it has custom code (Tauri) | One of them | Never by default |
| End to end | Electron: Playwright's Electron support. Tauri: WebdriverIO's Tauri service (`tauri-driver` on Linux and Windows, its embedded provider on macOS) | — | Never by default |
