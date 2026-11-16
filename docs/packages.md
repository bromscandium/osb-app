# Packages

Runtime and package manager: **Bun**. Lock file: `bun.lock`.

```bash
bun install            # from lockfile
bun start              # dev server
bun run typecheck      # tsc --noEmit
bun run db:generate    # regenerate Drizzle migration
```

Anything with native code is installed with `bunx expo install`, which resolves
the version compatible with the current SDK. Plain JavaScript dependencies use
`bun add`. Pinning an Expo-managed package by hand is how SDK upgrades break.

---

## Framework

### expo `~58.0.23`, react-native `0.88.1`, react `19.3.0`

New Architecture enabled.

### expo-router `~58.0.30`

File-based routing over React Navigation. `main` in `package.json` is
`expo-router/entry` — there is no `App.tsx`. Typed routes are on
(`experiments.typedRoutes`), so route strings are checked.

---

## Styling

### nativewind `4.2.6` + tailwindcss `3.4.19`

Tailwind for React Native. **Pinned to Tailwind 3.4 on purpose** — NativeWind 4
targets v3, and Tailwind 4's `@theme` configuration model is not compatible.
Do not upgrade Tailwind independently.

Wiring: `jsxImportSource: 'nativewind'` in `babel.config.js`, `withNativeWind`
in `metro.config.js` with `./global.css` as input, and
`/// <reference types="nativewind/types" />` in `nativewind-env.d.ts` so
`className` typechecks on RN components.

### class-variance-authority, clsx, tailwind-merge

Variants and class merging. `cn()` in `src/lib/utils.ts`.

---

## Database

### drizzle-orm `0.45.4` + expo-sqlite `~57.0.1`

Schema in `src/lib/db/schema.ts` is the source of truth; entity types come from
`$inferSelect`. The database is opened with `enableChangeListener: true`, which
is what makes live queries re-render on write.

`PRAGMA foreign_keys = ON` is executed explicitly — SQLite defaults it **off**,
so cascades would silently not fire without it.

### drizzle-kit `0.31.11` (dev)

`bun run db:generate` emits SQL plus `drizzle/migrations.js`, which is imported
by the app and applied at startup via `useMigrations`. Generated migrations are
committed and never hand-edited.

---

## Data and state

### @tanstack/react-query `5.106.1`

Owns network state only — bank provider calls. Local data does not go through
Query; Drizzle live queries handle it.

### zustand `5.0.16`

UI state only: filters, selected period, sheet visibility. Deliberately not
used as a server-state store, unlike the sibling projects — see
`docs/architecture.md`.

### @tanstack/react-form `1.33.3` + zod `4.4.3`

Form state and validation. zod is also the validator for AI tool inputs, so one
schema library covers both boundaries.

---

## UI

### lucide-react-native `1.69.0`

Icon set. Requires `react-native-svg` as a peer — icons _are_ SVG.

### react-native-svg `15.16.0`

Rendering engine for lucide and for custom icons.

### react-native-safe-area-context, react-native-screens, react-native-gesture-handler, react-native-reanimated

Navigation and gesture substrate. Reanimated 4 requires
`react-native-worklets/plugin` in `babel.config.js` — it is listed last, as the
plugin requires.

### react-native-keyboard-controller

Reports the keyboard height frame by frame, inside a `Modal` too, so content
follows the keyboard instead of jumping when Android's `keyboardDidHide`
arrives after it has already gone. `useKeyboardHeight` is its only consumer;
Reanimated's `useAnimatedKeyboard` is deprecated in its favour.

---

## Platform

### expo-secure-store

Android Keystore. Holds the optional Gemini key and bank tokens. Nothing
sensitive goes to `AsyncStorage`.

### expo-localization + i18next `26.3.6` + react-i18next `17.0.11`

Device locale detection and translation. Locales: `en`, `ua`.
`src/lib/i18n/types.d.ts` types the resource tree so a missing key fails `tsc`.

The device reports Ukrainian as ISO 639-1 `uk`; the app names the locale `ua`,
so `src/lib/i18n/index.ts` maps between them. Renaming one without the other
silently falls back to English.

### expo-local-authentication

Biometric prompt for app lock. Availability and enrolment are separate checks —
hardware can exist with no fingerprint enrolled, and the UI has to say which.

### expo-speech-recognition `56.0.1`

Wraps Android `SpeechRecognizer` / iOS `SFSpeechRecognizer`, New Architecture
compatible. Chosen over `@react-native-voice/voice`, which depends on the old
bridge and fails silently on RN 0.73+.

### expo-image-manipulator `~58.0.16`

Shrinks a receipt photo to 1200 px wide, JPEG at 0.7, before it is sent to the
model. A camera photo is several megabytes; the shrunk one reads just as well
and uploads in a fraction of the time. If shrinking fails the original is sent.

---

## Tooling

### eslint `9.39` + eslint-config-expo + typescript-eslint

Type-aware linting. **Pinned to ESLint 9** — ESLint 10 breaks
`eslint-plugin-react`, which `eslint-config-expo` depends on.

`@typescript-eslint/no-deprecated` is an **error**, not a warning. It is the
reason this is set up at all: it caught `z.number().finite()`, deprecated in
zod 4, on the first run.

Typed rules apply to `.ts`/`.tsx` only — applying them to the `.js` config
files fails, since those are outside the TS project.

### knip `6.44`

Unused files, exports and dependencies. Currently reports scaffold-stage noise:
`zod`, `zustand`, `date-fns` and `@tanstack/react-form` are installed ahead of
the features that use them. Informational for now, meaningful once features
land.

## Not yet installed

Added when the work that needs them starts, to keep the install surface honest:

- `victory-native`, `react-native-gifted-charts` — reports
- `@react-native-reusables` components — copied in per shadcn's model, as needed

## Dependencies nothing imports

Three packages are needed at runtime and referenced from no source file, so
every tool that looks for imports calls them unused:

- **react-native-tab-view** — expo-router loads it when a route uses `TopTabs`,
  which the dashboard does. Removing it builds cleanly and crashes on launch.
- **babel-plugin-transform-remove-console** — named as a string in
  `babel.config.js`.
- **@expo/ngrok** — fetched by the Expo CLI for `--tunnel`.

They are listed in `knip.json` under `ignoreDependencies`. Before removing
anything that scanner reports, check whether a framework asks for it by name.

## Held back

- **react-native-pager-view 8.0.2.** Expo SDK 58 asks for 9.x, which rewrites the
  Android pager on Jetpack Compose. On 9.x the page-scroll position reaches the
  bottom island late, so the island trails the swipe between pages. 8.0.2 keeps
  it in step; it is listed in `expo.install.exclude` so `expo-doctor` accepts it.
  Revisit when a 9.x release fixes the scroll events.
