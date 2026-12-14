# Env with Varlock

Read this only when the user picked Varlock for the "Env and secrets" row in
`interview.md`. Local `.env` files are the default, described in `repo.md`, and
nothing here applies to them.

Varlock (varlock.dev, npm `varlock`) swaps `.env.example` for a committed
`.env.schema`. The schema lists every variable with its type, where to get its
value, and whether it is sensitive. The values come from a source the user
picks below. This page names the decisions; take the syntax for each one from
Varlock's current docs while building.

## Follow-up questions

Ask these in the same round the user picks Varlock, and record the answers on
the decisions doc's env line.

1. **Where do development values come from?** Recommend the source that fits
   the reason the user gave for picking Varlock; if they named a manager,
   confirm it instead of asking. With no reason given, favour none.
   - Encrypted values in a gitignored local file (`varlock(local:…)`). The key
     is held by the machine's hardware where it has support (a TPM, the Secure
     Enclave), otherwise by a key file on the same disk, which only obscures
     the values.
   - A secrets manager or password manager the user already has, through a
     Varlock plugin (1Password, Bitwarden, Infisical, Doppler, pass, a cloud
     secret store…). Ask which one.
   - The host's development values ("By host" below). Varlock only checks them.
2. **Does Varlock run in production?** Ask once the Hosting row is settled,
   with that host's two options from "By host". Recommend leaving production as
   its host reference already runs it.

In "add a piece" mode, switching an existing product to Varlock starts from the
variables its code reads today. The schema must list all of them before
`.env.example` goes. The old plaintext `.env.local` files leave Varlock's load
paths before the new source is checked, so they can't hide a missing value;
when encrypted local values are the source, they are encrypted in place
instead. The check confirms the source supplies every key the old files set
that the app still reads, reporting any missing key by name, never a value.
Once it passes, no plaintext value stays on disk, and the setup checklist says
so. File it as one issue outside the catalogue (`issues.md`), risk `high`,
surface `security`, listing this reference and `repo.md`.

## Build rules

- **One list.** The committed `.env.schema` is the only list of variables. It
  replaces `.env.example` and the secret-keys list in `packages/env`. The
  product's own leak checks and the test setup's blanking take their lists from
  it, and the scrubber (`observability.md`) adds the schema's sensitive names
  to its own patterns. Every item has a type and a description or `@docs` link
  saying where its value comes from. Git ignores `.env*` except `.env.schema`,
  and no key file lives in the repo.
- **Command line only.** Varlock wraps commands (`varlock run --inject vars --
  …`, which leaves out the blob of every resolved value it otherwise injects)
  and checks the schema (`varlock load`). Don't add its framework integration
  (the Vite plugin), and turn off Bun's and Vite's own env-file loading, so
  only Varlock reads a source. The apps read `process.env` and `VITE_*` values
  as in the default, `packages/env` and the bootstrap (`apps.md`) load no file,
  and no build output, source map or image holds a resolved secret.
- **Development commands run under `varlock run --inject vars`.** When Railway
  supplies the values, that sits behind `railway run`, naming the development
  environment and the service ("By host"). The commands use the source only
  once it is set up: until then a fresh checkout starts the dev servers with
  empty values. Prove that once.
- **Development values never come from production.** They come from a local
  file, a host's development environment or path, or a development-only vault,
  read with access that can't reach production values.
- **Sensitive by default** (`@defaultSensitive`). Only values that aren't
  secret are marked not sensitive: plain settings (`APP_ENV`, hosts), the
  public identifiers in `observability.md` (Sentry DSNs, PostHog project keys)
  and the auth provider's publishable key. Anything that embeds a credential,
  such as a database URL, stays sensitive. Only `VITE_*` values reach the
  browser, as in the default. Varlock's redaction and `varlock scan` match
  exact values only, so they add to the product's own leak checks, never
  replace them.
- **`APP_ENV` is set explicitly** in every environment and in CI, and declared
  as an enum. Don't rely on Varlock's platform detection.
- **Required only in production.** Nothing is required in development or test,
  so the dev servers start with empty values, as in the default. In production
  a missing required value fails at start: in Varlock's check when it runs at
  start, otherwise in `packages/env`'s, which takes the required names from the
  schema at build. One check proves a production load fails when a required
  value is missing. It and the boot checks below run on stand-in values set in
  the environment, never resolving a real source.
- **Builds keep their inputs.** A build step that needs a secret (translation
  keys, the billing catalogue at prerender) gets it for that step only: from CI
  or the host as in the default, or from the development source for a local
  build. It bakes in only public values.
- **Types come from the schema** (`@generateTsTypes`), with icons turned off so
  generating them needs no network.
- **Tests and CI load no secret source.** Test commands, the end-to-end build
  and its servers included, never run under `varlock run` with a real source,
  so the guards in `testing.md` hold as they are; its separate job with a
  testing token keeps that token. CI checks the schema with `APP_ENV=test`,
  without resolving any secret.
- **The monorepo layout is decided while building:** one schema at the root or
  one per app, from Varlock's docs and the apps in the plan. Record the choice
  in `docs/architecture.md`.
- **Docs and issues follow the choice.** The setup checklist (`docs-system.md`)
  says where each value goes for the chosen source instead of `.env.local`, how
  a plugin signs in, and what each OS needs for encrypted values. `AGENTS.md`
  says a dev start may ask the user to unlock the source, and that an agent who
  can't unlock a source that is set up reports the server as not started. Every
  issue spec that touches env vars lists this reference.

## By host

Production values stay where the Hosting row's reference keeps them; Varlock
never moves them. When Varlock runs at start, it reads only what the host gives
that service, never a development source (a local file or a developer's
manager); on AWS that is its plugin reading the service's named parameters.
Each service it starts loads a schema, or a filtered part of one, holding only
the values it reads, so it neither needs nor gets another service's secrets.
One root schema loaded whole is for development and CI only. Each such service
has `varlock` pinned in its dependencies and its schema shipped with it, and
one check proves it boots with only its own values.

- **Railway** (`deploy-railway.md`, "Variables"): production values stay sealed
  Railway variables.
  - Production as it is: the servers read Railway's variables, and Varlock runs
    only in development and CI.
  - Varlock at start: each service's start command runs under `varlock run
    --inject vars`. Its values are checked at boot, and output that goes to a
    pipe or a file, as Railway's logs do, hides exact secret values.
  - Development values from Railway: a separate environment for development
    holds them, unsealed (`railway run` can't read sealed values). The dev
    commands name it and the service (`railway run --environment <development>
    --service <service> -- varlock run --inject vars …`), never relying on the
    linked ones.
  - Each service's watch paths include the schema files it loads, so a schema
    change deploys it.
- **AWS** (`deploy-aws.md`): secrets stay SSM SecureString parameters under
  `/<slug>/<target>/`.
  - Production as it is: the app keeps reading them once at start, and Varlock
    runs only in development and CI.
  - Varlock at start, for the container commands it wraps: its AWS plugin
    resolves the secrets from those parameters in place of the app's reader.
    Functions and anything unwrapped keep the reader. Each role still reads
    only its named parameters (`deploy-aws.md`), never a path.
  - Development values from AWS: a separate development path, read with the
    developer's own credentials, which can't reach production's.
