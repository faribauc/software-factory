# The bundled shape

The UI ships in the app, built from `packages/ui` screens like the
web apps (`ui.md`).

- With a backend, the core (Electron's main process, Tauri's Rust command)
  calls `apps/api`'s native client routes (sf-saas `native-clients.md`) and
  holds the token. The UI asks the core and never sees the token.
- **Sign-in** opens the provider's hosted sign-in in the system browser with
  PKCE and a `state` value. The return link carries a one-time code that the
  core exchanges for tokens. Read the provider's current desktop or native docs
  first: Clerk has an Electron SDK (the token exception in `app.md`), and
  WorkOS AuthKit supports PKCE for native apps. Refresh tokens rotate on each
  refresh. In the interview, check that the product's provider supports a flow
  for the chosen shell that keeps the token in the core; if not, ask: accept
  the provider's flow as a decision line, or choose the other shape.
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
