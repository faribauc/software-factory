# Marketing site and customer docs

`apps.md` has the shape every app follows.

## Marketing site (`apps/web`, port 3000)

**Prerendered entirely** at build; its own Railway service serves the files,
compressed ("Compression" below).

- Prerender from `/` following links; list unlinked pages (`/404`,
  `robots.txt`, `llms-full.txt`) in the config. Bundle server dependencies so
  the prerender uses one React.
- Every page sets its title, description and canonical URL through one
  `pageHead()` helper. The sitemap comes from the prerender, text files left
  out.
- `/404` prerenders to `404.html` with `noindex`; the server answers it with
  status 404.
- Home page, pricing (from the billing catalogue at build) and legal pages are
  the product's copy.
- Analytics stay light: Sentry errors, and PostHog only after Accept on the
  consent banner, never session replay or `identify()` (`observability.md`).
  The footer has a "Privacy choices" link (`consent.md`). Besides the files,
  the site's server has the route that writes the `consent` cookie and the
  `/ingest` proxy (`observability.md`).
- Links to the dashboard point at localhost in dev and the production URL in
  builds.

## Customer docs (`packages/docs`)

Markdown in `content/` with frontmatter (`title`, `description`, `section`,
`order`), compiled by a generator into a TypeScript module that's committed (a
test fails when it's stale), so the site and MCP bundle it without reading
files.

- Names, URLs and limits come from config through `{{token}}` placeholders
  filled at import; an unknown token throws.
- `<!-- … -->` comments are notes for authors, stripped before serving.
- Never link to internal docs or repo paths; every `/docs/…` link and anchor
  resolves (tested).
- The API reference matches the API: the same routes, error codes and limits.
  Never document an endpoint or option that doesn't exist.
- **Lean:** a page says what a customer needs to use the product (what to
  call, what it returns, its limits, what it costs, how to fix common errors)
  and nothing about how it's built (services, caches, storage, table names):
  that's for the internal docs (`docs-system.md`), so no architecture page and
  no diagrams of internals. A fact lives on one page, linked from the others.
  SDK recipes live in the SDK's repository (`sdk.md`), linked from the SDK
  page. The site's area doc carries this as a rule, so later pages keep to it.
- Exports: the page list and lookup, `toMarkdown(page)`, and keyword
  `searchDocs()` (title ×5, description ×3, body) for MCP; with the `llms.txt`
  extra, `llmsTxt()` and `llmsFullTxt()` in llmstxt.org format.
- The site renders pages with `marked` at build (heading ids matching docs
  anchors, highlight.js, scrolling tables), with "Copy as Markdown" and, with
  the extra, a `.md` twin at every page's URL plus `/llms.txt` and
  `/llms-full.txt`.
- Starter pages: overview, quickstart, API reference, plus SDK and AI pages
  when those extras are in.

## Compression

Nitro compresses nothing it serves (its build-time `compressPublicAssets` is
off by default and untried here), and Railway's edge passes responses on as
they are unless its CDN is on. `web` compresses its files itself: brotli, else
gzip, with `Vary: Accept-Encoding`. The other services: `deploy-railway.md`,
"Compression".

- **`web`:** `staticMiddleware` from `srvx/static` (srvx 1.x) serves the files
  from a Nitro middleware, with `serverDir: "./server"` and `serveStatic: false`
  (Nitro's own file handler off) in `nitro()`. Its `dir` is `.output/public`,
  resolved from the built module (`import.meta.url`), not the working directory,
  and the server fails at start when it's missing, outside dev, where Vite
  serves the files. Nitro runs `server/middleware/` files in name order, before
  TanStack Start, so on `web` the host allow-list is itself the first one
  (`1.hosts.ts`, `start-kit`'s check), letting `/health` through since Railway's
  healthcheck arrives as `healthcheck.railway.app`; the files come second
  (`2.files.ts`). srvx compresses text types from 1 KB to 10 MB; a path with no
  file goes on to the app (the consent and `/ingest` routes, the 404). Cache
  headers stay in route rules: `/assets/**` `public, max-age=31536000,
  immutable`, everything else revalidated. srvx's type list has no `.md`, so
  `2.files.ts` answers the `.md` twins itself as `text/markdown; charset=utf-8`,
  uncompressed (**open**, in `docs/roadmap.md` too). Checked on 2026-12-13 on a
  product served this way, with no CDN: pages and `/assets/*` JS answer
  `content-encoding: br`, or `gzip` when only gzip is accepted.
- **Railway's CDN, the alternative. Not confirmed:** turned on per service with
  `railway cdn enable --service web` (the IaC field, `cdn: { enabled: true }`,
  isn't confirmed; check the reference before writing it). Railway's CDN page
  (checked 2026-12-13) says the edge compresses what the service sends
  uncompressed, from 256 bytes, and forwards a response that already has
  `Content-Encoding` as is; it doesn't say outright that it compresses a
  response it doesn't cache (`x-cache: DYNAMIC`). Keep srvx until, with its
  `compress: false` in a preview environment, the compression check in
  `deploy-railway.md` ("Going to production") passes and a second request for
  an asset answers `x-cache: HIT`.

## Tests

Site: heading ids and anchors, SEO tags, robots, the 404, brotli on a page and
a JS file, `llms.txt` and the twins when present. Docs: freshness, tokens, no
internal links, search ranking.
