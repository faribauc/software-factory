# Consent for tracking (browser apps)

Every product meets the basic tracking rules from its first commit, whatever
tools it adds later. Everything a browser app stores or loads gets a category.
Whatever needs consent waits behind one banner, and a test keeps it that way.
This covers browser apps. Native apps aren't covered yet; that's a follow-up
for `sf-mobile` and `sf-desktop`. It is an engineering baseline, not legal
advice, and the legal copy is the user's (`lifecycle.md`).

## Categories

| Category | What | Consent |
| --- | --- | --- |
| Necessary | The sign-in session and CSRF cookies, the `consent` cookie itself, preferences written only when the user picks them (`theme`, locale), security and abuse protection | No; listed in the privacy policy |
| Analytics | Anything in the browser that measures or records use: product analytics events, with or without a stored identifier (cookieless counting included), session replay in any tool, `identify()`, embeds and widgets that measure use or set their own cookies | Yes |

Two things need no consent, but the privacy policy describes them: Sentry
errors and traces, which report faults rather than measure use and go through
the scrubber, and server-side captures, which run nothing on the device
(`observability.md`).

A new tool, embed or script gets its category before it ships. When in doubt,
it's analytics.

Marketing and advertising are not covered: no ad pixels and no "do not sell or
share" handling. The first product that needs them adds a category, updates
the policy and the banner, and decides that handling then.

## The registry

`packages/start-kit` exports one typed list of every cookie, `localStorage` or
`sessionStorage` key and IndexedDB database the browser apps may set, matched
by exact name or prefix. Each entry has:

- `category`: `necessary` or `analytics`;
- `area`: `cookie`, `localStorage`, `sessionStorage` or `indexedDB`;
- for a cookie, the `Path` and `Domain` it is set with;
- `provider`: us, or one of the processors named in the privacy policy;
- `purpose`, in one line;
- `lifetime`.

A tool's entries land in the same commit as the tool. The privacy page renders
its cookie table from this list, so the code and the policy can't drift apart.
The table never shows the raw key name; its columns are in `lifecycle.md`
("The privacy policy"). The names stay here for the gate, the cleanup and the
storage test.

## The choice

A `consent` cookie holds `granted` or `denied`. It uses the same attributes as
the `theme` cookie (`ui.md`, "Themes"), so every app on the
product's domain shares it. Its `Max-Age` is 6 months, and then the banner asks
again. It is written only when the user answers, and any other value counts as
no answer. The app writes it from a server response (`Set-Cookie`), not from
script, because Safari caps cookies written by script at 7 days.

The cookie is the one source of truth. A tool's own consent storage is set to
match it, and is never read instead of it.

## The gate

`packages/start-kit` exposes the current state (`granted`, `denied` or no
answer), a way to set it, and a subscribe function. A change reaches the
subscribers only once the cookie is written. If the write fails, the banner
says the choice wasn't saved and stays open. Each tool's wiring
subscribes, so a change mid-session takes effect at once, not only on the next
load. The gate posts every change on a `BroadcastChannel`, and re-reads the
cookie when a tab becomes visible again. A choice made in one tab reaches the
same app's other tabs at once (the channel is per origin), and the other apps'
tabs, or an expired cookie, when a tab next becomes visible. A tab acts on a
change it learns of this way as on its own: `granted` starts the tools, while
`denied` or no answer runs Withdrawal steps 2 and 3 there.

- An analytics tool runs only from `granted`: on Accept, or on a page load
  where `granted` is stored. Before an answer and after a first Decline its
  code doesn't download, it stores nothing and the browser sends it nothing.
  Once a tab learns of a withdrawal, it stores nothing there and starts no
  new request; what it had queued is dropped before it reaches the provider
  (`observability.md`).
  That holds for every analytics script, SDK, pixel and embed, in any mode. An embed that
  needs consent shows a placeholder, with a button that opens the banner,
  until then.
- A page load with no answer (first visit, an expired or cleared `consent`
  cookie) or with `denied` first deletes the registered analytics keys, before
  any tool starts. They include each tool's own record of an earlier choice,
  which could otherwise restore an old grant on its own.

## The banner

- It shows in every browser app that uses an analytics tool, to every visitor,
  wherever they are, until they answer. As specified, those are the dashboard
  and the marketing site.
- An app with no analytics tool shows no banner. As specified, the admin app
  is one.
- It is the `ConsentBanner` pattern from `packages/ui` (`ui.md`). Its one
  sentence says what is measured and recorded, and links to `/privacy`.
- It follows the product's design language and the direction picked in the
  design phase (`ui.md`, "Design phase"), like any other part of the app. It's
  built from the design system's own components and tokens (`Button`; the
  surface, type and spacing tokens) in light and dark, and its sentence takes
  its voice from the brand personality in `PRODUCT.md`. No stock
  consent-widget styling, third-party widget or one-off CSS.
- It comes first in the DOM and the tab order, though it shows at the bottom,
  so keyboard and screen-reader users reach it before the page. The page keeps
  focused elements clear of it (`scroll-padding-bottom`).

## Withdrawal

Changing your mind is as easy as answering. Every page that can show the
banner has a "Privacy choices" link that reopens it: in `AppShell`'s account
area, and in the footer of pages outside it (the signed-out pages, and the
site). Reopening moves focus to the banner; answering returns it to the
link. Choosing Decline there:

1. writes `denied`;
2. stops each tool through its own stop call;
3. deletes every analytics key the registry lists: cookies with the same
   `Path` and `Domain` they were set with, storage keys by name or prefix.

## Tests

- **Unit**, with injected fakes:
  - the cookie parser, where an unknown value means no answer;
  - each state change calls the subscribed starts and stops, including a
    change that arrives on the channel or from the visibility re-read;
  - withdrawal deletes the registered analytics keys.
- **End to end** (`testing.md`): `e2e/consent.spec.ts` is its own Playwright
  project, which builds and starts each browser app with placeholder provider
  keys aimed at the provider mock server (`VITE_*` keys are fixed at build).
  Only this suite sets keys; the others keep them empty. It walks each app's
  main pages and fails in four cases:
  - any cookie, storage key or IndexedDB database isn't in the registry;
  - any analytics key exists before an answer or after Decline, or at any
    point in an app that shows no banner;
  - the browser sends any request to `/ingest`, or downloads PostHog's code,
    on a page load where `consent` doesn't read `granted` (no answer,
    `denied`, a deleted cookie), or at any point in an app that shows no
    banner. The suite recognises PostHog's code by content, not by file name:
    a string only `posthog-js` holds, such as its `[PostHog.js]` log prefix,
    in any script response. Not one the app's own code holds, such as a
    registry key or an init option. So a static import that puts it in the
    initial bundle fails too;
  - any PostHog request or Sentry replay envelope reaches the mock after
    withdrawal. The browser may still send what it queued before the
    Decline; `/ingest` and Sentry's event processor drop it
    (`observability.md`).

  In each app with a banner, it walks the main pages in these states: no
  answer; Decline; Accept; Accept, then Decline through "Privacy choices".
  After Accept it checks that the analytics keys appear and that a PostHog
  request reaches the mock. That request proves the suite can see one: the
  test browser passes for a regular one (user agent, client-hint brands,
  `navigator.webdriver`), because PostHog drops a bot's events, and "no
  request" would otherwise prove nothing. After Accept, deleting the `consent`
  cookie and reloading leaves no analytics keys and sends `/ingest` nothing. It
  runs `expectAccessible(page)` with the banner open.

## Decisions to record

Each tool's category and the reason, and any product that departs from these
rules, such as a US-only product that drops the banner, or one that counts
visitors without consent in a cookieless mode.
