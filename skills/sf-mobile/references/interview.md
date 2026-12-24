# The interview

Ask as the sf-saas skill does: rounds of three or four questions, each naming
what's decided, the default, the strongest alternative and when it wins, with
your recommendation first. In "add to a product" mode, skip what the product
already decided (name, brand, auth provider, plans).

## Product rounds

**Round 1: the app**

1. In a paragraph: who it's for, what they do with it, what success looks like.
2. Who pays, if anyone: individual consumers, or organizations for their
   members? This decides the billing path (round 4) and, with a backend, solo
   or teams tenancy (sf-saas `auth.md`).
3. Name, slug, the bundle identifier and Android package (reverse domain,
   `com.<domain>.<slug>` by default), and the GitHub owner for the private
   repository.
4. Languages the users read.

**Round 2: the look**

1. The brand personality, references and anti-references, as in sf-saas
   round 2.
2. One brand look on both platforms, with native controls where people expect
   them (date pickers, sheets, menus, haptics: the `expo-native-ui` skill), or
   a fully platform-native look? Recommend the first.

**Round 3: the shape**

1. Platforms: iOS and Android, or one of them first?
2. Does it need a backend? Yes when it has accounts, syncs across devices,
   shares between users, sends push notifications or charges. With no backend,
   its data stays on the device.
3. Must it work offline? Yes means local data first (`app.md`), synced when a
   backend exists.
4. Device features: camera, photos, location, notifications, background tasks,
   health, contacts, biometrics. Each one is a permission with a purpose
   string and a store review question.

**Round 4: money**, only when it charges

1. Apply the store rule in `SKILL.md` to each store the app ships to.
2. The plans, as in sf-saas round 4.

**Round 5: accounts and legal**

1. Always: the privacy policy URL (both stores require one, so with no
   backend, say where the policy is hosted) and what data the app collects,
   for Apple's privacy labels and Google's data safety form.
2. With a backend: how an account ends, as in sf-saas round 5. Deletion starts
   in the app either way.
3. With a backend: social sign-in (Google, Facebook...)? Then Sign in with
   Apple too, or another login that meets App Review 4.8.

**Round 6: the stack**, only for rows below the answers put in doubt.

## The stack table

| Decision | Default | Alternatives | Switch when |
| --- | --- | --- | --- |
| Framework | Expo with development builds and continuous native generation (no committed `ios/` or `android/`) | Bare React Native; Flutter; Swift and Kotlin | A native SDK the app can't do without has no config plugin and writing one is out of reach |
| Navigation | Expo Router | React Navigation directly | Never by default |
| Components | `packages/ui-native`: React Native Reusables (shadcn's port) on NativeWind 4 and Tailwind 3, owned like `packages/ui` | gluestack-ui; Tamagui; Unistyles | NativeWind 5 is stable and Reusables supports it: move to Tailwind v4 and share the token CSS with `packages/ui` |
| Storybook | In the browser through React Native Web (`@storybook/react-native-web-vite`), port 6007 | On-device Storybook only | A component renders differently on web: add on-device Storybook for it (`app.md`) |
| Data | TanStack Query against the backend; `expo-sqlite` with Drizzle for offline or local-only data | MMKV or AsyncStorage for small state only | Never by default |
| Secrets on device | `expo-secure-store` (Keychain, Keystore) | — | Never |
| Auth | The backend's provider: Clerk's Expo SDK, or WorkOS AuthKit through the system browser with PKCE | — | Derived from the backend |
| Backend calls | `apps/api` routes for native clients with a bearer session token (`app.md`) | Calling the dashboard's server functions | Never: a native client can't call them |
| Billing | The backend's provider on the web dashboard (sf-saas `billing.md`); nothing in the app | In-app purchase through RevenueCat, synced into the same entitlements | Only when the user chooses it for a store under the store rule in `SKILL.md` |
| Push | `expo-notifications` through Expo's push service | APNs and FCM directly | Volume or a feature Expo's service lacks |
| Builds and updates | EAS Build, Submit and Update; `runtimeVersion` policy `fingerprint` | Local Xcode and Gradle builds; fastlane | EAS cost outweighs the setup it saves |
| Errors and analytics | Sentry (`@sentry/react-native`) and PostHog, through the same scrubber as the backend | One of them | Never by default |
| Unit tests | `vp test` for logic and for stories rendered through React Native Web | `jest-expo` | Component tests can't run under Vitest |
| End to end | Maestro flows against a development build on a simulator | Detox | Never by default |
