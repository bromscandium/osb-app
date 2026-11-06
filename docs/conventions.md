# Code Conventions

## General

- **TypeScript strict.** No `any`, no `@ts-ignore`. `noUncheckedIndexedAccess`
  is on — index access is `T | undefined` and must be narrowed.
- **No code comments.** Code is self-documenting. The single exception is a
  short note explaining a genuinely non-obvious constraint. Delete
  commented-out code rather than keeping it.
- **Absolute imports** with `@/` (mapped to `src/`). Route files import the
  generated migrations with a relative path, since `drizzle/` sits outside `src/`.
- **Import order:** third-party first, then internal `@/`.

---

## Complexity

ESLint holds every TypeScript function under `src/` and `scripts/` to:

| Rule                           | Limit                                                          |
| ------------------------------ | -------------------------------------------------------------- |
| `complexity` (cyclomatic)      | 10                                                             |
| `sonarjs/cognitive-complexity` | 12                                                             |
| `max-depth`                    | 3                                                              |
| `max-params`                   | 4                                                              |
| `max-nested-callbacks`         | 3 (5 under `tests/`, where `describe` and `it` nest by design) |

Past four arguments, pass an options object. Past the depth or complexity
limit, extract a named function, return early, or replace a chain of branches
with a lookup table. Never `eslint-disable` a limit.

Per file, `bun run fta:check` fails when any file under `src/` scores above the
FTA cap in `package.json`. **The cap only ever goes down**: lower it when a
refactor lowers the worst score, never raise it to let a file through.

Per function, `bun run crap` fails at a CRAP score of 30 or more for the logic
in `src/lib`, `src/store` and `src/features/*/domain`. Bring a score down with
a test or a split, not an exclusion.

## Naming

| Thing                 | Convention                               | Example                                |
| --------------------- | ---------------------------------------- | -------------------------------------- |
| Components            | `PascalCase`, file kebab-case            | `empty-state.tsx` → `EmptyState`       |
| Screens (expo-router) | file = route segment                     | `app/(tabs)/budgets.tsx`               |
| Hooks                 | `use<Thing>`                             | `useTheme`, `useThemeColor`            |
| Stores                | `store/<domain>.ts` → `use<Domain>Store` | `store/filters.ts` → `useFiltersStore` |
| Providers             | `providers/<bank>.ts`                    | `providers/monobank.ts`                |
| Utils                 | `camelCase`                              | `cn`, `toMicros`, `formatMoney`        |
| Types / interfaces    | `PascalCase`, no `I` prefix              | `Transaction`, `ExternalTx`            |
| Database columns      | `snake_case` in SQL, `camelCase` in TS   | `opening_balance` ↔ `openingBalance`   |

---

## Components

- **One component per file**, filename matches the component.
- **Definition:** always `export const ComponentName = …`. The one exception is
  expo-router route files, which must `export default`.
- **Props interface named `Props`, declared inline** in the same file.
- **No inline styles.** Use NativeWind classes with semantic tokens. The only
  permitted `style` prop is where a native component requires it and no class
  equivalent exists (`GestureHandlerRootView`, tab bar options).
- **Async states:** use `EmptyState` from `@/components/states` rather than
  ad-hoc placeholder markup.

---

## `lib/` or `features/`

`lib/` holds mechanism and knows nothing about money as a subject: the branded
`Micros` type, time parsing, the database client, theming, i18n, utilities.
Lift any of it into another app and it still works.

`features/` holds the domain: it knows what a transaction, a budget, a payee
is. If a module's name contains a business concept, it belongs here.

One deliberate exception: `lib/db/schema` declares the entities, because
Drizzle's schema is the source of truth for their types. Moving it under
`features/` would make the database client depend on a feature.

`providers/` composes what wraps the whole app — gestures, safe areas, theme,
query client, toasts, the lock gate — so the root layout stays a layout.
`hooks/` holds hooks used across features; a hook belonging to one feature
lives with that feature.

`lib/` is not a place for everything that is not a feature. Three roles kept
ending up there and each has its own home:

| Folder    | Holds                                                     | Test                                               |
| --------- | --------------------------------------------------------- | -------------------------------------------------- |
| `lib/`    | mechanism — database, money, time, i18n, theme            | would work unchanged in another app                |
| `config/` | constants describing this app — spacing, menu, tabs, URLs | changing it changes the product, not the behaviour |

Every table has one repository beside the schema it reads:
`lib/db/schema/transactions.ts` and `lib/db/repositories/transactions.ts`.
All SQL lives there and nowhere else, so a query is found by the table it
touches rather than by guessing which feature happens to own it — eight
features were already importing each other's queries, which means the
boundary was never real.

A repository takes SQL and primitives, never a feature's own types, or
`lib/` would depend on `features/`. Translating a domain filter into
conditions stays in the feature: `features/transactions/where.ts` turns a
`TransactionFilter` into the generic builders from `lib/db/filters` —
`oneOf`, `search`, `withinRange`, `magnitudeBetween` — which know about
columns and nothing else, and work for any table. A file
called `utils` is banned: it names no role, so whatever fits nowhere else ends
up inside it. `cn` lives in `lib/cn.ts` because that is what it is.

## Inside a feature

Every feature has the same three folders, so a file is found the same way in
all of them:

```
features/<name>/
  screens/     what a route renders — one per route, nothing else
  components/  pieces used only by this feature
  hooks/       hooks belonging to this feature
  domain/      rules and types, pure, no React
```

A hook is never `domain/`: it calls React, and `domain/` is what a test can
import without the React Native transform.

Files under `components/` and `screens/` are PascalCase, named after what they
export. Files under `domain/` are kebab-case, hooks are camelCase after the
hook itself.

`domain/` rather than `model/`, because `lib/db/schema` already holds the
models. Schema is the shape a row has in the database; domain is what the app
knows about that row.

A screen composes and nothing more. When one grows past roughly a hundred
lines it is holding pieces that want their own file: the tags screen was a
single 274-line file containing a list row, an editor dialog and a linked
transaction list, none of which the screen needed to know how to draw.

## Component taxonomy — where a file goes

Every component lives in exactly one folder under `src/components/`. Pick by
**role**, not by which screen happens to use it. Decision order:

1. **A styled primitive** (Text, Button, Card, Input)? → `ui/`. Never add app
   logic to these; wrap instead.
2. **Something the user types or picks a value into?** → `fields/`
   (`Field`, `AmountField`, `PickerField`, `IconField`…).
3. **A dialog, sheet or overlay?** → `overlays/`.
4. **A choice between options** (tabs, chips, a searchable list)? → `choice/`.
5. **A row or container inside a form or settings list?** → `rows/`.
6. **An async placeholder** (loading / empty / error)? → `states/`, and
   anything that reports progress → `feedback/`.
7. **Does it know about a domain entity?** → `features/<feature>/`. A component
   naming transactions or budgets is not generic, however reusable it looks.
8. Cross-cutting: `layout/` (Screen, headers), `navigation/`, `brand/`,
   `icons/` (custom SVG icons only — prefer lucide).

**No `Custom` prefix.** It was on twenty-seven files at once, which made it
carry no information: the folder already says what a thing is, and a name
repeated everywhere distinguishes nothing.

Rules of thumb:

- **No single-file junk-drawer folders.** If a component would be alone in a new
  folder, it belongs in one of the homes above.
- **Screen-specific starts next to its screen**; promote it to a shared folder
  only once a second caller appears.

---

## Spacing

Gaps come from `components/layout/Stack`, never from a `View` with a gap class.
Thirty-eight places wrote `<View className="gap-4">` by hand, which is how two
screens end up a pixel apart for no reason. `Stack` takes `section`, `field` or
`inline` and reads the token itself.

The scale lives in `src/lib/spacing.ts` and screens compose it rather than
picking their own padding. Changing the app's rhythm should be a change to that
file, not a sweep through every screen.

| Token                 | Use                              |
| --------------------- | -------------------------------- |
| `screenX` / `screenY` | Page content padding             |
| `sectionGap`          | Between cards and major sections |
| `fieldGap`            | Between fields inside a card     |
| `inlineGap`           | Between an icon and its label    |
| `rowY`                | Vertical padding of a list row   |

Ad-hoc values are acceptable only where a component genuinely needs a size the
scale does not describe, and then only inside that component.

## Safe areas

Insets are applied in exactly three places, and nowhere else:

- `components/layout/Screen` — top and bottom of a page
- the tab bar, in `src/app/(app)/(dashboard)/_layout.tsx`
- `components/overlays/Overlay` — the bottom of every sheet

A screen inside the tabs must not add the bottom inset itself: the tab bar
already carries it, and adding it twice leaves a visible gap. A sheet must not
add it either — the overlay does it for every sheet at once.

**The keyboard is not an inset.** Edge to edge is on, so `adjustResize` in the
manifest no longer shrinks the window when the keyboard opens — anything
pinned to the bottom stays underneath it until it lifts itself. Chrome that
floats at the foot of a screen watches the keyboard and translates up by
whatever it covers beyond the room already left below.

## Layering

```
lib/db          schema, client, migrations, seed   — the source of truth
lib/money       Micros type and conversions
lib/time        date parsing and normalisation
features/banks  AccountProvider interface + implementations
features/ai     tool schemas, scopes, tiers
lib/i18n        i18next setup and locale resources
lib/theme       imperative colour palette
store/          zustand, UI state only
components/     presentation
app/            expo-router routes
```

Rules:

- A component never talks to a provider directly — it goes through a query.
- A provider never touches the database — it returns `ExternalTx` and the sync
  layer persists.
- `lib/db` never imports from `components/` or `app/`.

---

## Data flow

**Local data** — Drizzle live queries. The component re-renders when the table
changes; there is no store to keep in sync.

**Network data** — TanStack Query. Retries, deduplication, background refresh
and staleness are configuration, not hand-written code.

**UI state** — zustand, and only genuinely UI-level state: active filters,
selected period, sheet open/closed. Never mirror database rows into a store.

A local row read through TanStack Query is the same mistake as mirroring it
into a store, and it fails the same way: three editors read an account, a
category and a transaction that way, and each showed the row as it had been
when it was last opened. Archiving an account and reopening it offered to
archive it again. Local reads take `useLiveData` or `useLiveQuery`, always.

---

## Money

Every monetary value is `Micros` — a branded signed integer, real value
`amount / 1_000_000`. The brand exists so that passing a plain number where an
amount is expected fails to compile.

Conversion happens **once, at the edge**: import, provider response, AI tool
input, manual entry. Nothing in the middle of the app converts.

**A rate is spent once and kept.** Every transaction stores `accountAmount` —
what it did to its account, in the money that account holds, at the rate of the
day it was written. A balance is therefore addition and reads no rate at all.
Today's rate reaches net worth and nothing else, because a hryvnia account does
not grow on a day nothing was spent. Reading the live rate at balance time is
what made an account drift overnight and what let a missing rate table quietly
count 76 koruna as 76 euro.

```ts
const amount = toMicros(12.5);
formatMoney(amount, 'UAH', { locale });
```

---

## Internationalization

- Every user-facing string goes through `t()`. No literal text in JSX.
- Add each key to **every** file in `src/lib/i18n/locales/`.
  `src/lib/i18n/types.d.ts` types the resource tree, so a missing key fails
  `tsc`, and `tests/unit/i18n` fails on one that exists in English and was
  never translated.
- A string interpolating `{{count}}` carries the plural forms its language
  needs, which is not always the two English has. The suite reads them from
  `Intl.PluralRules` rather than trusting the author.
- A locale is named by its language tag, not by a country. Ukrainian is `uk`;
  it shipped as `ua` for months and every Ukrainian plural was wrong, because
  `ua` is not a tag and `Intl` fell back to English rules.
- Dynamic keys are not statically checked — verify those by hand.

---

## Intl on the device

Bun has a complete ICU. Hermes does not, and the gap is silent: the call
returns, the value is merely wrong. It cost us three separate bugs, each of
which had a passing unit test.

| What                             | What Hermes does                                |
| -------------------------------- | ----------------------------------------------- |
| `NumberFormat`, `DateTimeFormat` | work                                            |
| `signDisplay: 'never'`           | **ignored** — the minus stayed on every expense |
| `Intl.DisplayNames`              | **missing** — every currency showed a bare code |

The rules that follow from it:

- **A formatted string must not depend on an option the platform may ignore.**
  Format the value you want. `formatUnsigned` takes the magnitude rather than
  asking `NumberFormat` to hide a sign.
- **Anything past `NumberFormat` and `DateTimeFormat` needs a fallback that
  works without it**, and the fallback is the primary path. Currency names come
  from the ledger; `Intl.DisplayNames` fills the gaps when it happens to exist.
- **A green unit test is not evidence.** `tests/unit/release/intl-surface.test.ts`
  pins which APIs the app is allowed to reach for, so a new one is a deliberate
  act and not an accident — but only the phone can say whether it works.

The same shape of bug lives outside `Intl`: NativeWind's `rounded-full` becomes
a `borderRadius` Android will not draw, and `adjustsFontSizeToFit` with
`numberOfLines` truncates text there and nowhere else. When a rendering bug
reproduces only on the device, suspect the platform before the logic.

---

## Styling

- Semantic tokens only: `bg-background`, `text-foreground`, `border-border`,
  `text-muted-foreground`, `text-income` / `text-expense` / `text-transfer`.
- **No hardcoded hex** in components. Imperative colours (lucide `color`, chart
  props, tab bar) come from `useTheme()`.
- Numeric spacing scale (`gap-3`, `px-4`). No arbitrary `[...]` values.
- Merge classes with `cn()`.
- Variants via `class-variance-authority`, not conditional string concatenation.

---

## Database

- Schema lives in `src/lib/db/schema/`, **one file per entity**, re-exported
  through `schema/index.ts`. Shared column builders are in `schema/shared.ts`
  and relations in `schema/relations.ts`. It is the single source of truth for
  entity types — export `$inferSelect` types, never hand-write a row interface.
- **There is no seed data.** The app starts empty; data arrives by manual
  entry, import or provider sync.
- After editing the schema, run `bun run db:generate` and commit the generated
  migration. Never edit a generated migration by hand.
- Migrations run on app start via `useMigrations`; seeding is idempotent and
  guarded by a `settings` row.

## Secrets

`lib/secrets` is the only module that touches `expo-secure-store`. Three did
once — the app lock, the metals key and the API keys page — each with its own
copy of the store options, and two of them wrote the same entry.

An identifier is namespaced by what the secret is for: `ai.gemini`,
`banking.monobank`, `rates.metalsApiKey`, `security.secret`. The API keys page
is built from that list, so what the app can hold is one file to read.

No key ships in any build. Everything here is entered by the person using it.

## Logging

Never `console` — ESLint refuses it outside `src/lib/log/sink.ts`, and a
release build strips it anyway. Use `logger(namespace)` from `src/lib/log`
and pass counts, durations, ids and failure kinds, never money, names, text or
paths. What may and may not be logged, where the file lives and how it is
exported is binding: see [specs/logging.md](../specs/logging.md).

What the person did is logged by the shared controls, not by screens: `Button`,
`IconButton`, `SquareButton`, `Press`, `Switch` and `Segmented` log `ui.tap`
with the i18n key of their label, and a row passes `list` and `index` so it
logs its position. Never hand a control a label to log that is not `t()` output.

## Help articles

Help articles are **written in English and are not translated**. Everything
else a person reads goes through `t()` and exists in every locale; these do
not, and the exception is deliberate. An article is a page of prose making
careful claims about what leaves the device and what a provider keeps. A
wrong translation of that is worse than an English one, and twenty-four of
them could not be kept true to each other as the app changes. The chrome
around them — the search field, the empty state, the section title — is
translated as usual.

They live as plain strings in `features/help/domain/articles.ts`, which keeps
them out of the locale files and out of the parity tests that would otherwise
demand twenty-four copies.

`domain/markdown.ts` is written rather than installed: it understands a
heading, a bullet and a paragraph, which is all an article uses, where a
library would bring a renderer and a set of Hermes quirks for three shapes.

There is no search over the articles. One was written and taken out again
while the section holds a single topic; it is in the history if five
articles ever become fifty.
