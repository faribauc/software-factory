# The hosted shape

The window loads `https://app.<domain>` (the dev server locally).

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
