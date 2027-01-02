---
name: sf-mobile
description: Interview the user about a mobile app for iOS and Android, built with Expo, then create its repository or add it to an existing product, and file ordered, accepted foundation issues for the sf-build and sf-ship skills. Use only when the user runs /sf-mobile in Claude Code or $sf-mobile in Codex.
---

# Mobile

Turn the mobile app the user has in mind into an Expo app that runs on a
simulator, inside a product repo, and a queue of accepted issues that build its
foundation.

A mobile app is built like any other product here. It follows the `sf-saas`
skill's steps and shares the references every product repo uses: the monorepo
and tooling (`repo.md`), the internal docs (`docs-system.md`), the design
system rules (`ui.md`), the design phase (`design-phase.md`) and the issue
format (`issues.md`). Read them in
`../sf-saas/references/`, next to this skill. This skill adds only what a
mobile app needs.

## Modes

- **New app** (run outside a product repo): a new product repo laid out like an
  sf-saas product, with `apps/mobile` as its first app. It has no backend unless
  the interview shows it needs one: accounts, sync across devices, sharing
  between users, push, or billing. Then the backend is built as a SaaS, from
  the sf-saas references and catalogue, in the same repo.
- **Add to a product** (run inside a product repo, usually an sf-saas one):
  read its `AGENTS.md` and docs, interview only about the app, add
  `apps/mobile`, and file its issues. The product's decisions (auth provider,
  brand, plans) win; where they differ from these defaults, follow the
  product's and say so in the report.

## References

| Reference | Holds |
| --- | --- |
| [interview.md](references/interview.md) | The question rounds and the stack table for a mobile app |
| [app.md](references/app.md) | The app in the monorepo, its design system, the backend link, billing, store rules, builds, tests and proof |
| [issues.md](references/issues.md) | The mobile foundation issues and how they join the SaaS catalogue |

## Steps

Run the sf-saas skill's steps 0 to 5 (`../sf-saas/SKILL.md`) with these
changes:

- **0. Project:** the thread is titled "<name>: mobile interview" and runs
  `/sf-mobile` (`$sf-mobile` for Codex). In "add to a product" mode there is no
  step 0: work in the product's own project.
- **1. Interview:** this skill's `interview.md`. When the app needs a backend,
  also ask the sf-saas interview rounds that backend depends on, and skip what
  the product already decided.
- **2. Decisions doc:** the same docs. `docs/architecture.md` also names the
  platforms, the backend (or none), the billing path and the Apple rule it
  relies on (see the rules below).
- **3. Skeleton:**
  1. New app only: create the private repository as sf-saas does.
  2. Scaffold with the official CLIs (`create-expo-app`, the React Native
     Reusables CLI, Storybook's CLI), never hand-written boilerplate. Read the
     `expo-router`, `expo-native-ui` and `vercel-react-native-skills` skills
     first when installed.
  3. Run the design phase first, in the mobile design system's browser
     Storybook (`app.md`). In "add to a product" mode the brand exists: carry
     its tokens over, skip the directions, and show the key screens only.
  4. Start Metro and Storybook in the background as soon as they exist. Open an
     iOS Simulator or Android Emulator in T3 Code's Device panel
     (`device_list`, then `device_open`), build the development app locally
     onto it (`bunx expo run:ios` or `run:android`; no EAS needed), and give
     the user Storybook's URL. Keep them running. With no simulator available
     (no iOS Simulator off macOS, or the tools aren't installed yet), say so,
     carry on in Storybook, and put the device tools first in the setup
     checklist.
  5. Build the rest of the skeleton from `repo.md` and `app.md`. New app: the
     workspace root, `packages/config`, `verify`, hooks, CI and docs, as sf-saas
     does, and with a backend, the rest of sf-saas step 3.5 that the backend's
     issues build on. Either mode: `apps/mobile` with its config derived from
     `packages/config`, `packages/ui-native`, and `eas.json` with its build
     profiles (written, never run).
  6. Run `verify` until it's green. New app: commit, push to `main`, and
     protect it. Add to a product: open a pull request the product's usual way
     (the `sf-pr` skill), and file the issues once it merges.

  Never create Apple, Google Play or Expo accounts. Never run an EAS build,
  submit or update, and never submit to a store. Those steps go in the setup
  checklist (`app.md`).
- **4. Issues:** file this skill's catalogue (`issues.md`) in the format of the
  sf-saas `issues.md`. Specs name this skill's references, and the sf-saas
  ones they need, by absolute path.
- **5. Report:** also a simulator screenshot of the app (`device_screenshot`)
  and the store steps waiting for the user.

## Rules every mobile app keeps

- **A paid app bills on the web, not in the app.** Billing is the backend's
  (sf-saas `billing.md`), on a minimal web dashboard: sign-in, `/billing` and
  `/account` (sf-saas `apps.md`). No in-app purchase unless the user chooses it for this product
  (next rule).
- **The app never shows prices, plans, upgrade prompts or links to buy**, on
  any storefront. When a plan limit is reached, it says only that the feature
  isn't included in the current plan.
- **When a store requires in-app purchase, stop and ask.** During the interview,
  check the current rules for each store the app ships to, because court rulings
  keep changing them. On iOS, an app that unlocks features paid for on the web
  must also sell them as in-app purchases (3.1.3(b)), unless an exception fits:
  reader apps (3.1.3(a)), goods and services used outside the app (3.1.3(e)),
  apps sold to organizations for their members (3.1.3(c)), or a free companion
  to a paid web VoIP, cloud storage, email or web hosting service (3.1.3(f)).
  Google Play has its own billing policy. If no exception fits, explain it and
  ask the user to choose for this product: also sell the plans in the app,
  charge nothing in that store's app (paid features stay off there, even for
  people who paid on the web), or sell to organizations. In-app purchase
  replaces the rule above for that store, and that product then shows its plans
  inside the app. Record the choice and the rule it rests on in
  `docs/architecture.md`.
- **An app that creates accounts lets people delete them from inside the app**
  (App Review 5.1.1(v)), and Google Play also requires a web page for deletion
  requests. Deleting must really delete: closing an account that reopens when
  the user signs in again isn't enough. When the product's account ending is
  close-then-purge (sf-saas `lifecycle.md`), stop and ask how the app's delete
  fits it.
- **Everything in the app binary is public.** No secret in the bundle or in
  `EXPO_PUBLIC_*`; only public identifiers go there.
- **With a backend, the sf-saas rules apply to it unchanged.** The tenant comes
  from the verified session token, never from the app's input.
- **Native modules are added with `bunx expo install`**, so their versions
  match the Expo SDK.
- **Accessible on device:** every control has an accessible label and role,
  text scales with the system font size, touch targets are at least 44 points,
  contrast meets WCAG 2.2 AA, and motion respects reduced motion.
- **Proof is on a simulator.** UI changes are shown with a Device panel
  screenshot, in light and dark, not only in Storybook.
- **Agents never build for the stores, submit, or publish an over-the-air
  update** unless asked.
- **Metro, Storybook and the simulator stay up** while work goes on, as the
  sf-saas dev-server rule says.
