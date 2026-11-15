# OSB — Project Guidance

Personal finance tracker for Android. Expo SDK 58 + expo-router, local-first
SQLite, no backend.

## Commands

- **Install:** `bun install`
- **Dev:** `bun run dev` (forwards port 8090 to the device, then starts Metro)
- **Android:** `bun run android`
- **Type check:** `bun run typecheck`
- **Lint:** `bun run lint` (type-aware; `@typescript-eslint/no-deprecated` is an error)
- **Test:** `bun run test` (pure, database, load) —
  `bun run test:components` renders components under Jest, `bun run test:all`
  runs both. End-to-end is Maestro against a device; see `tests/e2e/README.md`.
- **Dead code:** `bun run deadcode` (`bun run knip:deps` for dependencies only)
- **Complexity:** `bun run fta:check` (fails above the FTA cap), `bun run fta:report`
  (the 15 worst files)
- **CRAP:** `bun run coverage` then `bun run crap`
- **Dependency audit:** `bun run audit`
- **Mutation tests:** `bun run test:mutation` (about seven minutes; weekly in CI)
- **Format:** `bun run format`
- **Seed a local database:** `bun run db:seed`
- **Import a Bluecoins backup:** `bun run db:import`
- **Generate migration:** `bun run db:generate` (after editing `src/lib/db/schema/`)
- **Add package:** `bunx expo install <name>` for anything with native code,
  `bun add <name>` otherwise

Bun is the package manager and runtime. npm/yarn/pnpm are not used.

## Stack

Expo SDK 58, React 19.3, React Native 0.88, TypeScript 6 (strict), expo-router,
NativeWind 4 + Tailwind 3.4, Drizzle ORM + expo-sqlite, TanStack Query,
TanStack Form + zod, zustand, lucide-react-native, i18next.

## Core Mandates

- **TypeScript strict. No `any`, no `@ts-ignore`.**
- **No code comments. None.** Not a doc block, not a note on a constraint, not
  a `{/* */}` in JSX. Code is self-documenting; anything that needs explaining
  belongs in `docs/` or in a name. The only text permitted in a comment is a
  tool directive that changes behaviour (`eslint-disable`, `@ts-expect-error`).
  Delete commented-out code.
- **Money is `Micros`.** All monetary values are signed integers in micro-units;
  the real value is `amount / 1_000_000`. `src/lib/money` owns the branded type
  and every conversion. Never store or pass a raw float amount — the branded
  type makes that a compile error. Expenses are negative, income positive.
- **Timestamps are ISO-8601 UTC strings.** Anything entering the app from an
  import or a provider goes through `src/lib/time/normaliseToIso` first, which
  accepts zoneless timestamps with and without milliseconds and treats them as
  device-local.
- **Three data owners, no overlap.** TanStack Query owns network state, Drizzle
  live queries own local database reads, zustand owns UI state only (filters,
  selected period). Never mirror database rows into a zustand store.
- **No key ships in any build.** Cloud AI is bring-your-own-key, read from
  `expo-secure-store` at runtime. Never commit a key, never embed one — an APK
  is a zip and `strings.xml` is one `grep` away.
- **Every user-facing string goes through `t()`.** Add each key to **every**
  locale under `src/lib/i18n/locales/`; `src/lib/i18n/types.d.ts`
  makes a missing key a compile error, `tests/unit/i18n` makes an untranslated
  one a test failure, and `TranslationKey` from `src/lib/i18n/keys` types any
  key held in data rather than written inline. A string interpolating
  `{{count}}` carries the CLDR plural forms of its language, not one form.
- **The device is the only witness.** Bun has a full ICU and Hermes does not,
  so `signDisplay` is ignored and `Intl.DisplayNames` is absent — both with a
  green unit test. Never let a formatted string depend on an option the
  platform may quietly drop, give anything past `NumberFormat` and
  `DateTimeFormat` a fallback that is the primary path, and see a rendering
  change on the phone before calling it done. See
  [docs/conventions.md](docs/conventions.md#intl-on-the-device).
- **Repeated UI is data-driven.** A screen that renders the same block more
  than twice builds it from a list, and that list lives in a helper module
  under `features/`, not inside the component.
- **Semantic colour tokens only.** No hardcoded hex in components. Tailwind
  classes come from `tailwind.config.js`; imperative colours (chart props, icon
  `color`) come from `useTheme()`.
- **Never a raw `<Text>`, `<Pressable>` or `<TextInput>`** where a component in
  `src/components/ui/` exists. Wrap, do not re-implement.
- **Functions over needless classes.** A class only for genuine per-process
  state (a provider connection, a sync queue). Everything else is functions and
  hooks. SOLID here means module boundaries and interfaces, not hierarchies.
- **DRY after the third repetition**, not the first. Premature abstraction costs
  more than duplication.
- **Data modules never import React Native.** A module holding data (lists,
  config, mappings) carries an `IconName` string, not a component, so it stays
  testable without the RN transform. `components/icons/registry` resolves names
  to components.
- **Providers are open for extension.** Adding a bank means adding a file that
  implements `AccountProvider` — never editing the ones that exist.
- **Complexity has limits.** Cyclomatic ≤ 10, cognitive ≤ 12, nesting depth ≤ 3,
  parameters ≤ 4 per function. The FTA cap in `package.json` only ever goes
  down. CRAP stays under 30 for the logic in `src/lib`, `src/store` and
  feature `domain/` code. Split a function rather than disabling a rule.

## Documentation

- **Architecture:** [docs/architecture.md](docs/architecture.md)
- **Conventions:** [docs/conventions.md](docs/conventions.md)
- **Design system:** [docs/design.md](docs/design.md)
- **Packages:** [docs/packages.md](docs/packages.md)
- **Testing:** [docs/testing.md](docs/testing.md)
- **AI and voice:** [docs/ai.md](docs/ai.md)
- **File formats:** [docs/file-formats.md](docs/file-formats.md)
- **Privacy policy:** [docs/privacy-policy.md](docs/privacy-policy.md)
- **Store metadata:** [fastlane/README.md](fastlane/README.md)
- **Roadmap:** [docs/roadmap.md](docs/roadmap.md)
- **Boundary contracts:** [specs/](specs/) (template: [specs/_template.md](specs/_template.md))

`docs/` is reference reading. `specs/` is binding — check it before touching a
boundary.

## Branching

`main` (protected, release-only, the default branch the repository page shows)
← `develop` (integration) ← `update/*` | `feature/*` | `fix/*` | `chore/*` |
`docs/*`.

All work lands in `develop`. A pull request opened against `main` from any
other branch is moved onto `develop` by the `retarget` workflow, and
`main-source-guard` refuses anything into `main` that is not `develop`. Pull
requests from `develop` into `main` also run `release-gate`: an APK size limit
and the Maestro flows on an emulator. See [CONTRIBUTING.md](CONTRIBUTING.md).
