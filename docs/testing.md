# Testing

```bash
bun test              # everything
bun run test:unit     # pure functions only
bun run test:db       # schema, migrations, constraints
```

Tests live under `tests/`, mirroring the shape of the code they cover. They are
never placed beside sources.

```
tests/
  unit/    pure functions — money, time, category tree, settings data, locales
  db/      migrations, foreign keys, indexes, defaults
```

## Runner

**`bun test`**, the runtime's built-in runner. No test framework is installed.

This is not a shortcut. The alternative, vitest with `better-sqlite3`, requires
a native build through `node-gyp`, which fails on this machine and would make
the suite unrunnable for anyone without a working toolchain. Bun ships
`bun:sqlite`, Drizzle ships a `bun-sqlite` driver, and the pairing runs the
**real generated migrations** against a real in-memory SQLite database with no
native compilation at all.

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

### Locales

`en.json` and `ua.json` must define the same key set, contain no empty strings,
and use identical interpolation placeholders. `tsc` catches a key that is
missing from the type, but not one that exists in English and was never
translated.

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

| Hook         | Runs                                                           |
| ------------ | -------------------------------------------------------------- |
| `pre-commit` | lint-staged (prettier + eslint --fix), `typecheck`, unit tests |
| `pre-push`   | `typecheck`, full `lint`, full test suite                      |

Database tests are excluded from `pre-commit` and run on push — they are fast,
but the commit hook should stay under a second.

## Not covered yet

- **Component rendering.** Requires `jest-expo` plus
  `@testing-library/react-native`, a second runner with the RN transform. Worth
  adding when screens hold real logic; today they are stubs.
- **End-to-end.** Maestro, once flows exist to drive.

Neither belongs in a git hook when it lands — a hook slow enough to provoke
`--no-verify` protects nothing. Both belong in CI.
