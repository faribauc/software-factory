# The mobile app

## In the monorepo

```
apps/mobile/          Expo app: app/ routes, app.config.ts, eas.json, e2e/
packages/ui-native/   design system for the app, with its stories
packages/contract/    route schemas shared with the backend (with a backend)
```

- Scaffold with `bunx create-expo-app@latest apps/mobile`, then remove the
  template's example screens. Expo detects the Bun workspace, and Metro needs
  no monorepo settings of its own. `bunx expo-doctor` passes before the first
  commit.
- Add native modules with `bunx expo install <name>`, never `bun add`, so
  versions match the SDK. Upgrade the SDK with the `expo-upgrade` skill.
- `app.config.ts` derives the name, slug, scheme, bundle identifier, Android
  package and the backend's URL from `packages/config`. Nothing repeats.
- Metro bundles the app, not Vite. Vite+ still runs over it: `vp check`
  formats, lints and type checks it, and `vp test` runs its tests from an app
  `vite.config.ts` that holds only the `test` block.
- Scripts: `dev` (Metro on 8081), `ios`, `android`, `storybook` (6007), `e2e`
  (Maestro). Add these ports to the product config's `LOCAL_PORTS` and to
  `AGENTS.md`.
- **Reaching the local backend:** the iOS Simulator reaches the computer at
  `localhost`. On Android, run `adb reverse tcp:3004 tcp:3004` and use
  `localhost` too, since the local host allow-list accepts loopback only
  (sf-saas `deploy-railway.md`). Never widen the allow-list for a device.
- `EXPO_PUBLIC_*` values are compiled into the app. Only public identifiers go
  there: the backend URL, the auth provider's publishable key, Sentry's DSN,
  PostHog's key.

## Design system (`packages/ui-native`)

The `ui.md` rules apply, with these differences:

- Components come from React Native Reusables, added with its CLI from
  `packages/ui-native` (`bunx --bun @react-native-reusables/cli@latest add
  <name>`), each with its stories and its export in the same change. The app
  imports only from `@<slug>/ui-native`, enforced by the same
  `no-restricted-imports` override for `apps/mobile/**` (`@rn-primitives/*`,
  `class-variance-authority`).
- **One brand, two token files** when the product also has `packages/ui`.
  NativeWind 4 runs on Tailwind 3, and `packages/ui` runs on Tailwind v4, so
  the tokens are written twice under the same names, and a test parses both
  files and fails when a name or a value differs. When NativeWind 5 is stable
  and Reusables supports it, both use one file.
- **Storybook in the browser** uses `@storybook/react-native-web-vite` on 6007
  with phone viewports by default. Set the framework's
  `options.pluginReactOptions.jsxImportSource` to `"nativewind"`, process
  Tailwind CSS with PostCSS's `tailwindcss` plugin, and load it in the preview.
  Set Tailwind's `presets` to include `nativewind/preset` and `darkMode` to
  `'class'` for the theme toolbar.
- **On-device Storybook** is added only for components that render differently
  on web (gestures, sheets, native pickers). Wire it so it never ships: Metro's
  `withStorybook` wrapper is enabled only when `EXPO_PUBLIC_STORYBOOK_ENABLED`
  is `true`. The Storybook route group and the app's group both map to `/`, so
  the root layout guards each with `Stack.Protected` and only one is ever
  active. `bun run storybook:device` sets the variable and starts Metro.
- **Themes:** light and dark, following the system until the user picks one in
  settings. The pick is stored on the device and applied with NativeWind's
  `useColorScheme`, and the navigation theme and status bar follow it.
- **Fonts:** the brand's open fonts, bundled with `expo-font` at build time.
  Never loaded from a CDN at run time.
- **Native feel:** platform controls where people expect them, following the
  `expo-native-ui` skill; `vercel-react-native-skills` for lists, images and
  animation.

## The backend link

With a backend, the app calls `apps/api` as `native-clients.md` in the sf-saas
skill says: bearer session tokens, `withSession`, the app version header, and
schemas from `packages/contract`.

- One typed client in the app, built on those schemas. TanStack Query calls it,
  and nothing else calls `fetch`.
- **Sign-in** uses the provider's hosted or native flow, never custom screens.
  With Clerk, the Expo SDK, its token cache in `expo-secure-store`, and
  `getToken()` before each request. With WorkOS, AuthKit in the system browser
  (`expo-web-browser`) with PKCE and a `state` value checked on return, coming
  back through the app's scheme, the tokens in `expo-secure-store`, and the
  refresh token rotated on each refresh. Read the provider's current Expo docs
  first.
- **Deep links are untrusted input.** Any page or app can open the app's
  scheme, and Expo Router makes every route reachable that way. Parse each
  link with zod, accept a sign-in return only while a sign-in this app started
  is pending and its `state` matches, and never act on a link without the
  user.
- After sign-in, and after a `409 session_required`, the app calls the session
  route and follows its answer (`native-clients.md`): refresh and call again,
  or show the first-run screen. A `401` refreshes the session once and
  retries; if that fails, the app signs out. A `403 organization_unavailable`
  signs out with a message. A `426` shows the "update the app" screen. A
  `403 terms_required` opens the terms on the web.
- **Offline:** reads come from TanStack Query's persisted cache, or from the
  local database when the app must work offline. The cache, local data and the
  queue are kept per user and tenant. Writes made offline wait in the queue,
  each with its `Idempotency-Key`, and replay only for the user and tenant
  that made them.
- **Signing out clears the account's data from the device:** the persisted
  cache, synced local data and the queue, so the next account never sees them.

Without a backend, data lives in `expo-sqlite` through Drizzle, migrated when
the app starts, and tests use an in-memory database.

## Billing

The rules are in `SKILL.md`. The app reads the account's entitlements from the
backend, which syncs them from its billing provider (sf-saas `billing.md`). The minimal web
dashboard is the sf-saas rows this skill's `issues.md` lists. If the user chose
in-app purchase for a store, M5 builds it: the store purchase synced into the
same entitlements, and the billing provider kept for the web.

## Push and translations

- **Push:** ask for permission when the user turns on something that notifies
  them, never at launch. The device's push token is registered with the backend
  for the signed-in user, and removed on sign-out.
- **Translations:** the app follows the device language, with a setting to
  override it. With a backend that already translates (sf-saas
  `translations.md`), the app uses the same language codes and the account's
  language; the library for React Native is chosen in the issue.

## Store rules the app is built for

Check the current App Review Guidelines and Google Play policies when a spec
depends on them. Account deletion and in-app purchase are in `SKILL.md`. These
also hold at the time of writing:

- **Sign in with Apple**, or an equivalent private login, when the app offers
  social sign-in (4.8).
- **A privacy policy URL**, Apple's privacy labels, Google's data safety form,
  and an iOS privacy manifest for the required-reason APIs the app and its
  libraries use (`ios.privacyManifests` in the app config).
- **A purpose string** for every permission, saying why in the user's terms.
  Ask for a permission at the moment it's needed, never at launch.
- **A demo account** for the reviewers when the app requires sign-in.

## Builds and releases

- `eas.json` profiles: `development` (a development build for the
  simulator), `preview` (internal testing) and `production`, each on its own
  EAS Update channel. `runtimeVersion` uses the `fingerprint` policy.
- Agents never run `eas build`, `eas submit` or `eas update` unless asked. The
  `sf-release` skill bumps the app's version and flags runtime changes.
- CI runs `verify` on every pull request, `expo-doctor` included. Store builds
  are started by the user.

## Tests and proof

- `vp test` covers logic, with the sf-saas test guards (`testing.md`) whenever
  a backend exists: no network, no real provider.
- Run stories through React Native Web in `packages/ui-native` (sf-saas
  `testing.md`, "Story tests"). Set `storybookUrl` to `http://localhost:6007`
  for failure links. Use a NativeWind class for the dark contrast check. See
  sf-saas `repo.md` for local and CI Chromium setup.
- **NativeWind 4 skips component registration in test mode.** Both themes
  can pass with no styles. Add a local file to both browser projects'
  `test.setupFiles` that imports `"react-native-css-interop/dist/runtime/components"`
  for its side effects. Add the same internal path to each project's
  `optimizeDeps.include` to avoid a first-run reload. Keep a `play` assertion
  on a themed control's computed colour to catch missing styles after upgrades.
- Maestro flows live in `apps/mobile/e2e/` and run against a development build
  on a simulator. Selectors use test ids, never translated text. Running them
  in CI is a roadmap item until the app ships.
- **Proof on a simulator:** open one in T3 Code's Device panel (`device_list`,
  `device_open`), drive it with the `agent-device` command it returns, and
  attach a `device_screenshot` of each changed screen in light and dark, with
  the system text size raised once.

## Setup checklist phases

The `docs/setup.md` phases for the app, after the backend's own (sf-saas
`docs-system.md`): local tools (Xcode, Android Studio, a simulator and an
emulator, Maestro, `eas-cli`) · Expo account and `eas init` · Apple Developer
Program · Google Play Console · bundle identifiers and store listings · signing
credentials (managed by EAS) · push credentials · the first internal build
(TestFlight, Play internal testing) · store review with the demo account.
