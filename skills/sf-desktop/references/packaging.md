# Packaging, signing and updates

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
