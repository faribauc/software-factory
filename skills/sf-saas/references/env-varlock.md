# Env with Varlock

Read this only when the user picked Varlock for the "Env and secrets" row in
`interview.md`. Local `.env` files are the default, described in `repo.md`,
and nothing here applies to them.

Varlock (varlock.dev, npm `varlock`) swaps `.env.example` for a committed
`.env.schema`. The schema lists every variable with its type, where to get its
value, and whether it is sensitive. The values come from a source the user
picks below. This page names the decisions; take the syntax for each one from
Varlock's current docs while building.

## Follow-up questions

Ask these in the same round the user picks Varlock, and record the answers on
the decisions doc's env line.

1. **Where do local values come from?** Offer these without favouring any one:
   where secrets live is the user's preference.
   - Encrypted values in a gitignored local file (`varlock(local:…)`). The key
     is held by the machine's hardware where it has support (a TPM, the Secure
     Enclave), otherwise by a key file on the same disk, which only obscures
     the values.
   - A secrets manager or password manager the user already has, through a
     Varlock plugin (1Password, Bitwarden, Infisical, Doppler, pass, a cloud
     secret store…). Ask which one.
   - The host's development values ("By host" below), or another tool that
     sets the environment, such as direnv. Varlock only checks them.
2. **Does Varlock run in production?** Ask once the Hosting row is settled,
   with that host's two options from "By host". Recommend leaving production
   as its host reference already runs it.
3. **For encrypted values only:** which operating system each developer uses,
   so the setup checklist covers what their machine needs.

In "add a piece" mode, switching an existing product to Varlock starts from
the variables its code reads today. The schema must list all of them before
`.env.example` goes.

## Build rules

- **One list.** The committed `.env.schema` is the only list of variables. It
  replaces `.env.example` and the secret-keys list in `packages/env`. Every
  item has a type and a description or `@docs` link saying where its value
  comes from. Every other `.env*` file stays ignored by git.
- **Command line only.** Varlock wraps commands (`varlock run --inject vars --
  …`, which leaves out the blob of every resolved value it otherwise injects)
  and checks the schema (`varlock load`). Don't add its framework integration
  (the Vite plugin): the apps read `process.env` and `VITE_*` values as in the
  default, `packages/env` and the bootstrap (`apps.md`) read the environment
  and load no file, and no build output, source map or image holds a resolved
  secret.
- **Sensitive by default** (`@defaultSensitive`). Only the public `VITE_*`
  identifiers are marked not sensitive, so the browser rule stays as it is.
  The product's own checks that secrets stay out of the client bundle, server
  output and logs take their list of secrets from the schema's sensitive
  items. Varlock's redaction and `varlock scan` match exact values only, so
  they add to those checks, never replace them.
- **`APP_ENV` is set explicitly** in every environment and in CI, and declared
  as an enum. Don't rely on Varlock's platform detection.
- **Required means required where it's used.** Mark values required for the
  environments that read them, so production-only values are required only
  when `APP_ENV` is `production`; `varlock init`'s default leaves empty items
  optional. One check proves a production load fails when a required value is
  missing.
- **Builds check only what they bake in:** the public values. Secrets are
  checked where the server reads them: at start when Varlock runs in
  production, or by the default setup's checks when it doesn't.
- **Types come from the schema** (`@generateTsTypes`), with icons turned off so
  generating them needs no network.
- **Tests and CI load no secret source.** Test commands, the end-to-end build
  and its servers included, never run under `varlock run` with a real source,
  so the guards in `testing.md` hold as they are. CI checks the schema with
  `APP_ENV=test` and no secrets.
- **The monorepo layout is decided while building:** one schema at the root or
  one per app, from Varlock's docs and the apps in the plan. Record the choice
  in `docs/architecture.md`.
- **Docs and issues follow the choice.** The setup checklist (`docs-system.md`)
  says where each value goes for the chosen source instead of `.env.local`,
  including how a plugin signs in. Every issue spec that touches env vars lists
  this reference.

## By host

Production values stay where the Hosting row's reference keeps them; Varlock
never moves them. Development values never come from production.

- **Railway** (`deploy-railway.md`, "Variables"): production values stay
  sealed Railway variables.
  - Production as it is: the servers read Railway's variables, and Varlock
    runs only in development and CI.
  - Varlock at start: each service's start command runs under
    `varlock run --inject vars`. Every value is checked at boot, and output
    that goes to a pipe or a file, as Railway's logs do, hides exact secret
    values.
  - Development values from Railway: a separate environment for development
    holds them, unsealed (`railway run` can't read sealed values), and
    `railway run` against it goes in front of the dev commands.
  - Each service's watch paths include the schema files it loads, so a schema
    change deploys it.
- **AWS** (`deploy-aws.md`): secrets stay SSM SecureString parameters under
  `/<slug>/<target>/`.
  - Production as it is: the app keeps reading them once at start, and
    Varlock runs only in development and CI.
  - Varlock at start: its AWS plugin resolves the secrets from those
    parameters and replaces the app's own reader. Each task or function role
    still reads only its named parameters (`deploy-aws.md`), never a path.
  - Development values from AWS: a separate development path, read with the
    developer's own credentials, which can't reach production's.
- **Moving from Railway to AWS** keeps the schema. Only where production
  values come from changes, as above.
