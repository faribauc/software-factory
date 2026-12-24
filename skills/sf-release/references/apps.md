# Releasing apps and deployed services

Part of step 2 of the `sf-release` skill.

For an Expo app, the release also bumps iOS
`buildNumber` and Android `versionCode` where the repo sets them by hand rather
than leaving them to EAS. Flag any change in the resolved `runtimeVersion` per
platform, including one that follows the app version (the `appVersion`
policy): installed builds won't receive updates published for the new runtime.
For a desktop app, bump the version wherever its config reads it (Electron: the
app's `package.json`; Tauri: `tauri.conf.json`, or the `package.json` it points
to, with `Cargo.toml` and `Cargo.lock` following), and keep every copy equal.
Its tag usually starts a signed build that publishes to the update host, so
name in the plan the channels and platforms that will offer it as an update.
A service that deploys on every push to the default branch and has no version
(for example on Railway) has nothing to release: leave it out, and name any
deploy the release pushes will start.
