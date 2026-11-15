# Design System

## General style

Calm, dense, legible. A finance app is read far more often than it is
interacted with, so the priorities are scanability and trustworthy typography
over decoration.

- **Colour is used sparingly** — the chosen accent for primary actions, and the
  three semantic transaction colours. Everything else is neutral.
- **Amounts are the loudest element on any row.** Nothing competes with them.
- **Both themes are first-class.** Dark mode is not an afterthought; the app is
  opened at night, in shops, one-handed.

---

## Colour

There is **one** source of colour: `buildPalette` in `src/lib/theme/build.ts`.
It produces the palette used both imperatively (lucide `color`, chart series,
tab bar) and as the CSS variables the Tailwind tokens resolve against, applied
once at the root. Classes and props therefore cannot disagree.

### Accent

User-selectable: teal, indigo, amber, rose or forest.

**Surfaces are derived from the chosen accent's hue.** Picking indigo moves the
whole interface cool; picking amber moves it warm. Hardcoding a single surface
hue was the earlier mistake — it left a green-tinted shell sitting behind a
blue button.

A **monochrome** surface mode drops the hue entirely: black and grey chrome,
with colour kept only for amounts and controls.

`saturation` scales the chroma of every accent and semantic colour in one step
(vivid / normal / muted).

### Launcher icon

The launcher icon is **not** part of the theme and cannot follow it. Android
reads it from the package's resources, so every variant is baked into the APK
at build time as an `activity-alias`, and switching one on is all the app can
do. A user-supplied image is impossible without a third-party launcher.

Eighteen variants ship: black on white, white on black, and blue, yellow,
green and red each applied two ways — as the bars over a black or white
background, or as the background behind black or white bars.
`src/features/appearance/app-icons.ts` lists them, and the aliases it names
come from the `expo-alternate-app-icons` block in `app.json`. A variant added
in one and not the other resolves to nothing at runtime.

### Semantic — transactions

| Token      | Role                                   |
| ---------- | -------------------------------------- |
| `income`   | Positive amounts, inflow               |
| `expense`  | Negative amounts, outflow              |
| `transfer` | Movement between own accounts, neutral |

These three are **never** used for anything other than transaction direction.
Reusing them for status or category would break the one association the user
learns immediately.

`colorVision` replaces this triad for deuteranopia, protanopia and tritanopia
using Okabe-Ito colours. It swaps red and green out rather than darkening them,
because darkening does not make them distinguishable.

### Icon

The app icon is deliberately **not** accent-coloured: flat monochrome, white
bars on near-black, with no gradient, no partial opacity and no shadow. It stays
legible at small launcher sizes and never contradicts whichever accent the user
has chosen.

### Surface

`background`, `card`, `popover`, `border`, `input`, `muted`,
`muted-foreground`, `destructive`, `success`, `warning`.

---

## Typography

Uses the platform system font. A finance app benefits more from a familiar,
well-hinted numeral set than from a brand typeface.

| Variant      | Size | Weight | Use                               |
| ------------ | ---- | ------ | --------------------------------- |
| `title`      | 30   | 700    | Screen title                      |
| `heading`    | 20   | 600    | Section, empty-state title        |
| `subheading` | 16   | 500    | Card title                        |
| `body`       | 16   | 400    | Default                           |
| `label`      | 14   | 500    | Field labels, card section labels |
| `caption`    | 12   | 400    | Hints, metadata, muted            |

Applied through the `Text` component's `variant` prop — never by composing
`text-*` classes at the call site.

---

## Radius

|         | Value              |
| ------- | ------------------ |
| `sm`    | 6                  |
| default | 9                  |
| `lg`    | 12 (`--radius`)    |
| `xl`    | 16 — cards, sheets |
| full    | pills, avatars     |

---

## Spacing

Tailwind numeric scale (4 px steps).

| Context             | Value             |
| ------------------- | ----------------- |
| Screen edge padding | `px-4`            |
| Between cards       | `gap-4`           |
| Between form fields | `gap-4`           |
| Within a card       | `gap-2` / `gap-3` |
| Inline elements     | `gap-2`           |

---

## Element states

| State    | Behaviour                                                                   |
| -------- | --------------------------------------------------------------------------- |
| Press    | `active:opacity-80`. No scale — it reads as lag on mid-range devices        |
| Disabled | `opacity-40`                                                                |
| Focus    | Ring in `ring`                                                              |
| Loading  | `ActivityIndicator` in `primary`; skeletons for lists once real data exists |

## Form fields

A field in a form names itself inside, never above. A text field is
`quiet` (its label becomes the placeholder), a grid picker is `bare` with its
label as the placeholder, a date field is `quiet short`. A label sits above a
field only where the field can hold a value that does not say what it is and
no placeholder could show — a toggle row keeps its own label.

---

## Motion

Reserved and functional. Nothing decorative.

| Type                    | Duration         | Easing   |
| ----------------------- | ---------------- | -------- |
| Micro (press, toggle)   | 150 ms           | ease-out |
| Entrance (sheet, modal) | 250 ms           | ease-out |
| Screen transition       | platform default | —        |

Reanimated is available, but the default is no animation. Motion has to earn
its place by clarifying a relationship, not by existing.

---

## Icons

**lucide-react-native**, `strokeWidth` 1.75 for inline icons and 1.5 for large
empty-state glyphs. Size 20 in rows, 24 in tab bars, 40 in empty states.

Custom SVG goes in `src/components/icons/` and is reserved for marks lucide
cannot express — chiefly bank logos, which arrive with the provider work.

---

## Navigation

Two levels, and each has one job.

**Four bottom tabs** are the things looked at daily:

```
Transactions · Accounts · Budgets · Reports
```

They are **swipeable as well as tappable**, so the common move between
neighbouring screens costs a thumb flick rather than a reach. Transactions is
first and is the default route.

**A drawer** holds everything else — categories, tags, backup, import/export,
connections, AI, app lock, appearance, language, about. There is deliberately no
settings tab: it would be a second door into the same room.

Adding a transaction is a rounded square button at the bottom right, sized for a
thumb and placed where the hand already is.
