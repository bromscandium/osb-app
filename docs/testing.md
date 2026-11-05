# Testing

```bash
bun run test             # pure functions, database, load
bun run test:components  # rendering and interaction, under Jest
bun run test:all         # both runners
bun run test:unit        # pure functions only
bun run test:db          # schema, migrations, constraints
bun run test:load        # hot paths against twenty thousand transactions
maestro test tests/e2e/config.yaml   # a device or emulator, see tests/e2e/README.md
```

Tests live under `tests/`, mirroring the shape of the code they cover. They are
never placed beside sources.

```
tests/
  unit/       pure functions, one folder per domain
    appearance/ budgets/ calendar/ categories/ data/ db/ i18n/ money/
    navigation/ recurring/ release/ security/ time/ transactions/ widgets/
  db/         migrations, foreign keys, indexes, defaults
  load/       the hot paths, against a ledger the size of a real one
  components/ rendering and interaction, the only folder Jest reads
  live/       the assistant against a real model, run by hand
  e2e/        Maestro flows against an installed build
  fixtures/   typed factories shared across the suites
```

`live/` is the only suite that leaves the machine, so it is not in `test` and
not in a hook. `bun run test:ai` puts six questions to a real model and checks
that it asks for the right tool, keeps to the protocol, follows up from what
was said before, and proposes a change rather than making one. It earns its
keep: the assistant was answering nothing at all against Gemini while every
offline test passed, and only this suite saw it — see
[docs/ai.md](ai.md).

It reads `OSB_AI_KEY` and `OSB_AI_MODEL` from `.env`, which Bun loads on its
own and `.gitignore` keeps out of the repository; `.env.example` records the
names. The key must never be given a name starting with `EXPO_PUBLIC_`, since
Expo inlines those into the bundle and an APK is a zip. Without a key the
whole suite skips rather than fails. It paces itself at five seconds a request
because the free tier counts them.

`load/` exists because the app was killed by the heap twice: once on import
and once on opening the transaction list. Those failures were invisible to a
suite whose largest input was four rows. The tests build twenty thousand
transactions and hold each hot path to a time budget — filtering, day
summaries, the widget snapshot and money formatting. They are deliberately
generous: they catch an accidental quadratic or an `Intl` constructed per
row, not a ten-percent regression.

Fixtures are `fishery` factories under `tests/fixtures/`, never random.
A test that fails once in a hundred runs is worse than no test, so nothing
draws from a random source; volume comes from the factory's sequence, which
is deterministic.

A folder under `unit/` names the domain it covers, not the file. `money/`
holds the branded type, balances and the calculator together, because a
change to one of them is a change to all three. A flat `unit/` was the
earlier shape and it stopped saying anything once it passed a dozen files.

## Runners

Two, because the split is real.

**`bun test`** covers `unit/`, `db/` and `load/`. The alternative, vitest with
`better-sqlite3`, requires a native build through `node-gyp`, which fails on
this machine and would make the suite unrunnable for anyone without a working
toolchain. Bun ships `bun:sqlite`, Drizzle ships a `bun-sqlite` driver, and the
pairing runs the **real generated migrations** against a real in-memory SQLite
database with no native compilation at all.

**`jest` with the `jest-expo` preset** covers `components/`. Bun cannot load
React Native — `index.js` opens with Flow syntax — so components were the one
layer with no coverage at all. Jest is pinned to the 29 line because jest-expo
57 is built against it; jest 30 pairs a 30 runtime with a 29 mocker and dies on
`clearMocksOnScope`.

The pure and database suites must not pay for the RN transform, and component
tests cannot run without it. Hence two, and `bun run test` is scoped by path so
the two never read each other's folders.

### What Jest cannot see

**Tailwind classes do not resolve.** NativeWind compiles `className` through
Metro, and there is no CSS pipeline under Jest, so a class produces no style.
`nativewind/test` has its own `render` that compiles the config, but adopting it
means giving up React Native Testing Library.

This costs less than it sounds. Anything the app depends on visually is already
an inline style or an imperative colour from `useTheme()` — that was forced by
the Android bug where a compiled class replaced an inline `style` object. Those
are exactly what these tests assert. Class-only styling is left to the eye and
to `e2e/`.

**RTL 14 is asynchronous.** `render` and `fireEvent` both return promises. An
un-awaited interaction leaves the tree un-rerendered and the failure reads as a
missing element, not a missing `await`.

## What is covered, and why

### Money

The branded `Micros` type stops a plain number being passed where an amount is
expected, but the compiler cannot check arithmetic. These tests do:

- `toMicros(-6845.85)` equals `-6845850000`, matching the verified reference
  data — the value that would be silently wrong by a factor of 10,000 if the
  scale were ever mistaken for cents
- `0.1 + 0.2 !== 0.3` in floats, but the micro-unit addition of the same values
  is exact
- rounding is round-half-away-from-zero, not truncation
- `parseAmountInput` accepts both `.` and `,`, and rejects `Infinity` rather
  than treating it as a number

### Time

Zoneless timestamps appear in imports in two shapes, with and without
milliseconds. Both are parsed, both are interpreted as **device-local** — the
test asserts `00:00:00` stays midnight rather than shifting by the UTC offset,
which is the failure mode that moves every imported transaction by hours.

Unparseable input returns `null`, never an `Invalid Date` that propagates.

### Database

These exist because the failures they catch are silent:

- **Foreign keys are enforced.** SQLite defaults `PRAGMA foreign_keys` to
  **off**, so every `ON DELETE` clause in the schema is decorative until it is
  turned on. The test asserts the pragma is on and that cascades actually fire.
- **Deleting a category nulls the reference rather than deleting the
  transaction.** Losing financial records when tidying up categories would be
  unrecoverable.
- **`(connectionId, externalId)` rejects a duplicate**, allows the same external
  id on a different connection, and does not constrain manual transactions,
  which have no external id. This constraint is the entire basis of idempotent
  bank sync.
- **`amount` is `INTEGER`, `fx_rate` is `REAL`.** A schema change that made
  amounts floating point would reintroduce exactly the precision problem
  micro-units exist to avoid.
- **A new connection defaults to enabled.** This regressed once already, when
  splitting the schema into per-entity files replaced an explicit
  `.default(true)` with a shared helper that defaults to `false`.

### Components

The primitives in `components/ui/`, the choosers, the rows, the empty state, the
confirmation and the amount pad. The pad gets the most, because it is the one
component that computes rather than displays: an expression is evaluated, not
stored, and backspace and clear behave.

Everything is asserted through what a user can reach — role, label, text — never
through a component's internals.

### Locales

The parity suite reads the locale directory rather than a hardcoded pair, so a
new file is covered the moment it lands. Every locale must:

- define the same base keys as `en.json`, no more and no fewer
- carry exactly the plural categories `Intl.PluralRules` requires for its
  language — Polish needs `one/few/many/other`, Japanese only `other`
- pluralise the same keys English pluralises
- use identical interpolation placeholders
- contain no empty strings
- be registered in the resource bundle, and use a language code the platform
  recognises

That last one exists because Ukrainian shipped as `ua` for months. `ua` is not a
language tag, so `Intl` fell back to English plural rules and Ukrainian counts
were wrong for every value except one. It is `uk` now, with `ua` kept as an
alias for devices that report it.

`tsc` still catches a key that is missing from the type; the suite catches one
that exists in English and was never translated.

## Design constraint this imposes

A module holding **data** must not import React Native, or it cannot be tested
without the RN transform. This surfaced immediately: `features/settings/sections`
originally embedded lucide icon components, which pulled in React Native and
broke the test on Flow syntax.

The fix was structural rather than a test workaround — the data now carries an
`IconName` string and `components/icons/registry` maps it to a component.
`satisfies Record<IconName, LucideIcon>` keeps the two in sync at compile time.

Keep data modules free of component imports.

## Git hooks

Managed by husky, installed by `bun install` via the `prepare` script.

| Hook         | Runs                                                                           |
| ------------ | ------------------------------------------------------------------------------ |
| `pre-commit` | lint-staged (prettier + eslint --fix), `typecheck`, unit tests                 |
| `pre-push`   | `typecheck`, full `lint`, `format:check`, both test runners, `deadcode`, `fta` |

Database tests are excluded from `pre-commit` and run on push — they are fast,
but the commit hook should stay under a second. Component tests are on push for
the same reason: the RN transform costs seconds, not milliseconds.

End-to-end flows are in neither. They need a device and a signed build.

## End-to-end

`tests/e2e/` holds Maestro flows: navigation, the amount pad through to a saved
row, search and filters, the language round trip, and the widget deep link.
See [tests/e2e/README.md](../tests/e2e/README.md) for how to run them.

They drive an installed APK, so they run on a device and not in CI — the release
build is signed with a keystore that is not in the repository. **They are unrun
as committed.**

## Not covered yet

- **Screens.** The component suite stops at reusable pieces. A screen pulls in
  live queries and the router, which needs more mocking than it is currently
  worth.
- **The importer against a real `.fydb`.** Verified by hand against a real
  backup, not by a test — the file is personal and cannot go in the repository.
  A synthesised one would only test the synthesiser.

## Reanimated under Jest

Component tests resolve `react-native-worklets` through the resolver the
package ships:

```js
resolver: 'react-native-worklets/jest/resolver';
```

Without it, importing anything that reaches Reanimated fails at collection with
`Cannot read properties of undefined (reading 'loadUnpackers')` — the native
worklets module is pulled in instead of its web implementation, and no amount
of `jest.mock('react-native-reanimated')` helps, because the mock itself
imports worklets.

## Continuous integration

| Workflow            | When                                               | What                                                                                                                            |
| ------------------- | -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `checks`            | every pull request, pushes to `main` and `develop` | types, lint, format, dead code, dependency audit, a secret scan, complexity (FTA), CRAP, component tests, tests; an APK on push |
| `release-gate`      | pull requests from `develop` into `main`           | a release APK under the size limit, then the Maestro flows on an emulator                                                       |
| `mutation`          | Mondays and on demand                              | Stryker over money, time and the ledger SQL; the report is uploaded                                                             |
| `retarget`          | a pull request opened against `main`               | moves it onto `develop` unless it comes from `develop`                                                                          |
| `main-source-guard` | pull requests into `main`                          | fails anything that does not come from `develop`                                                                                |

Bun is pinned to the version used locally, so a new Bun release cannot change a
run on its own. Dependabot opens weekly updates against `develop` for packages
and actions.

`bun run audit` fails on high and critical advisories. Four are ignored, each in
build tooling rather than anything the app ships, and each without a fixed
release yet: `decode-uri-component` (GHSA-qr28-fpjm-wq7f), `image-size`
through Metro (GHSA-5p2g-fcmc-qvqq, GHSA-w3rx-r6r6-pgpr) and `zod` 3 through the
Expo CLI (GHSA-mrhx-c7xc-m3w5). Drop an ignore as soon as its fix lands.

## Complexity and CRAP

| Check      | Command                            | Fails when                                                            |
| ---------- | ---------------------------------- | --------------------------------------------------------------------- |
| Complexity | `bun run fta`                      | any file under `src/` scores above the FTA cap in `package.json`      |
| CRAP       | `bun run coverage && bun run crap` | any function in the scoped directories has a CRAP score of 30 or more |

`bun run fta:report` prints the 15 worst files. CRAP comes from
[crap4ts](https://www.npmjs.com/package/@danibram/crap4ts) over the LCOV that
`bun test --coverage` writes to `coverage/lcov.info` (gitignored). It is scoped
to `src/lib/**`, `src/store/**` and `src/features/*/domain/**`, the code the
bun runners exercise. Components are tested under Jest and produce no bun
coverage, so they are out of scope, and a file no bun test loads is skipped
rather than scored at zero coverage. Both jobs feed the required
`Code quality` check in CI.
