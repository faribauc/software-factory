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
   - Encrypted values in a gitignored local file (`varlock(local:…)`),
     unlocked by a key tied to the machine.
   - A secrets manager or password manager the user already has, through a
     Varlock plugin (1Password, Bitwarden, Infisical, Doppler, pass, a cloud
     secret store…). Ask which one.
   - Values another tool puts in the environment, such as the host's CLI or
     direnv. Varlock only checks them.
2. **Does Varlock run in production?** Either the host keeps setting values as
   it does today and Varlock checks the schema only in the build and CI, or the
   servers start under `varlock run` so their output also hides secret values.
   Recommend the first unless the user wants that log redaction.
3. **What the chosen source needs**, from Varlock's docs for it. For encrypted
   values, the operating system: the key's protection differs by OS, and Linux
   needs the TPM tools installed. For a plugin, how it signs in on the
   developer's machine and in CI.

In "add a piece" mode, switching an existing product to Varlock starts from
the variables its code reads today. The schema must list all of them before
`.env.example` goes.

## Build rules

- **One list.** The committed `.env.schema` is the only list of variables. It
  replaces `.env.example` and the secret-keys list in `packages/env`. Every
  item has a type and a description or `@docs` link saying where its value
  comes from.
- **Sensitive by default** (`@defaultSensitive`). Mark public only the
  identifiers that may reach the browser; the product-wide rule on browser
  values still holds. With Varlock's framework integration, an unmarked item
  reaches client code, so the default matters even more there.
- **Required values say so.** Put `@required` on each value that must exist.
  The default `varlock init` writes leaves empty items optional.
- **The environment wins.** Values already in the process environment override
  the schema and any file, so injected values fill the schema's empty items.
- **`APP_ENV` is set explicitly** in every environment and declared as an enum.
  Don't rely on Varlock's platform detection. Production-only requirements
  depend on it; prove the build still passes in CI where it may be unset.
- **Commands run under `varlock run --inject vars -- …`** unless the framework
  integration loads Varlock itself. `--inject vars` leaves out the blob of every
  resolved value that is otherwise injected.
- **Types come from the schema** (`@generateTsTypes`), with icons turned off so
  generating them needs no network.
- **Leak checks stay.** Varlock's redaction and `varlock scan` match exact
  values. Keep the product's own checks that secrets stay out of the client
  bundle and logs. Use `varlock scan` too only after it catches a secret
  planted in a test build.
- **Tests are unchanged.** The test setup still pins the database, blanks every
  provider key and loads no env source (`testing.md`).
- **The monorepo layout is decided while building:** one schema at the root or
  one per app, from Varlock's docs and the apps in the plan. Record the choice
  in `docs/architecture.md`.
- **The setup checklist** (`docs-system.md`) says where each value goes for the
  chosen source, instead of `.env.local`.
