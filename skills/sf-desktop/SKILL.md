---
name: sf-desktop
description: Interview the user about a desktop app for macOS, Windows and Linux, built with Electron or Tauri, then create its repository or add it to an existing product, and file ordered, accepted foundation issues for the sf-build and sf-ship skills. Use only when the user runs /sf-desktop in Claude Code or $sf-desktop in Codex.
---

# Desktop

Turn the desktop app the user has in mind into an app that opens a window,
inside a product repo, and a queue of accepted issues that build its
foundation.

A desktop app is built like any other product here. It follows the `sf-saas`
skill's steps and shares the references every product repo uses: the monorepo
and tooling (`repo.md`), the internal docs (`docs-system.md`), the design
system (`ui.md`), the design phase (`design-phase.md`) and the issue format
(`issues.md`). Read them
in `../sf-saas/references/`, next to this skill. The renderer is React, Vite
and Tailwind v4, so the app uses `packages/ui` as it is. This skill adds only
what a desktop app needs.

## First, ask whether it needs to be a desktop app

If the reason is "an app in the dock or taskbar", an installable web app does
that from a manifest, with no second app to build, sign and update. When the
app needs nothing a browser can't do (a tray or menu bar icon, global
shortcuts, wide access to local files, local hardware, background work while
no window is open), recommend the web app. Stop only if the user agrees.

## Modes

- **New app** (run outside a product repo): a new product repo laid out like an
  sf-saas product, with `apps/desktop` as its first app. It has no backend
  unless the interview shows it needs one (accounts, sync, sharing, billing).
  Then the backend is built as a SaaS, from the sf-saas references and
  catalogue, in the same repo.
- **Add to a product** (run inside a product repo, usually an sf-saas one):
  read its `AGENTS.md` and docs, interview only about the app, add
  `apps/desktop`, and file its issues. The product's decisions win; where they
  differ from these defaults, follow the product's and say so in the report.

## References

| Reference | Holds |
| --- | --- |
| [interview.md](references/interview.md) | The question rounds and the stack table for a desktop app |
| [app.md](references/app.md) | The app in the monorepo, security defaults, themes, billing, tests and proof |
| [hosted.md](references/hosted.md), [bundled.md](references/bundled.md) | The shape the interview chose, with its sign-in |
| [packaging.md](references/packaging.md) | Packaging, signing, updates, the setup checklist phases |
| [issues.md](references/issues.md) | The desktop foundation issues and how they join the SaaS catalogue |

## Steps

Run the sf-saas skill's steps 0 to 5 (`../sf-saas/SKILL.md`) with these
changes:

- **0. Project:** the thread is titled "<name>: desktop interview" and runs
  `/sf-desktop` (`$sf-desktop` for Codex). In "add to a product" mode there is
  no step 0: work in the product's own project.
- **1. Interview:** this skill's `interview.md`. When the app needs a backend,
  also ask the sf-saas interview rounds that backend depends on, and skip what
  the product already decided.
- **2. Decisions doc:** the same docs. `docs/architecture.md` also names the
  shell (Electron or Tauri), the shape (hosted or bundled), the platforms and
  how the app is distributed and updated.
- **3. Skeleton:**
  1. New app only: create the private repository as sf-saas does.
  2. Scaffold with the shell's official CLI (`app.md`), never hand-written
     boilerplate.
  3. Run the design phase first, in `packages/ui`'s Storybook
     (`design-phase.md`). In "add to a product" mode the brand and the design
     system exist: show only the desktop screens the plan adds, if any.
  4. Start the app in development mode in the background as soon as it exists,
     with the renderer's dev server on its fixed port, and keep it running.
     Show the user a screenshot of the window (`app.md`).
  5. Build the rest of the skeleton from `repo.md`, `app.md` and
     `packaging.md`. New app: the
     workspace root, `packages/config`, `packages/ui`, `verify`, hooks, CI and
     docs, as sf-saas does, and with a backend, the rest of sf-saas step 3.5
     that the backend's issues build on. Either mode: `apps/desktop` with its
     security defaults, and the packaging config (written, never run for a
     release).
  6. Run `verify` until it's green. New app: commit, push to `main`, and
     protect it. Add to a product: open a pull request the product's usual way
     (the `sf-pr` skill), and file the issues once it merges.

  Never create Apple, Microsoft or other signing accounts, never sign or
  publish a build, and never upload to an update host or a store. Those steps
  go in the setup checklist (`packaging.md`).
- **4. Issues:** file this skill's catalogue (`issues.md`) in the format of the
  sf-saas `issues.md`. Specs name this skill's references, and the sf-saas
  ones they need, by absolute path.
- **5. Report:** also a screenshot of the app's window and the signing and
  distribution steps waiting for the user.

## Rules every desktop app keeps

- **The UI is untrusted.** It runs behind a content security policy and
  reaches the system only through what it's granted: Tauri capabilities scoped
  to what each window uses, or Electron's sandboxed renderer with a small,
  validated bridge (`app.md`).
- **The app navigates only to its own origins.** Every other link opens in the
  user's browser, and only `https` links.
- **Secrets never ship in the app.** Everything in it is public. The user's
  tokens are stored in the OS keychain, never in plain files or
  `localStorage`.
- **Billing runs on the web** (sf-saas `billing.md`). A directly distributed app may open the web
  dashboard's `/billing` page in the browser. A build for the Mac App Store
  follows the `sf-mobile` skill's billing rules, since Apple's rules apply there
  too: no prices or upgrade controls in it, including in a hosted window,
  unless the user chose in-app purchase for it under the store rule.
- **A Mac App Store build that creates accounts lets people delete them from
  inside the app**, under the `sf-mobile` skill's account-deletion rule
  (including its close-then-purge question).
- **With a backend, the sf-saas rules apply to it unchanged.**
- **Accessible:** WCAG 2.2 AA as on the web, plus full keyboard use of the
  menus and the window, and the OS's reduced-motion and contrast settings.
- **Proof is the real window.** UI changes are shown with a screenshot of the
  running app, not only Storybook.
- **Agents never sign, publish or upload a build, or start an update** unless
  asked, and **never approve a release deployment**: that approval is the
  user's gate.
- **The renderer's dev server and the app stay up** while work goes on, as the
  sf-saas dev-server rule says.
