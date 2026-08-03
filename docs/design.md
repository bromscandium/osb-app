# Design System

## General style

Calm, dense, legible. A finance app is read far more often than it is
interacted with, so the priorities are scanability and trustworthy typography
over decoration.

- **Colour is used sparingly** — teal for identity and primary actions, and the
  three semantic transaction colours. Everything else is neutral.
- **Amounts are the loudest element on any row.** Nothing competes with them.
- **Both themes are first-class.** Dark mode is not an afterthought; the app is
  opened at night, in shops, one-handed.

---

## Colour

Tokens are HSL triples in `global.css` and mapped in `tailwind.config.js`. An
imperative copy lives in `src/lib/theme` for props that cannot take a class
(lucide `color`, chart series, tab bar).

### Brand

| Token                                                                         | Light | Dark | Role |
| ----------------------------------------------------------------------------- | ----- | ---- | ---- |
| The accent is user-selectable: teal, indigo, amber, rose or forest. Whichever |
| is chosen, **the surfaces are derived from its hue**, so the whole interface  |
| moves together rather than leaving a green shell behind a blue button.        |

A monochrome surface mode drops the hue entirely — black and grey chrome, with
colour kept only for amounts and controls.

The app icon is deliberately **not** accent-coloured. It is flat monochrome,
white bars on near-black, with no gradient, no partial opacity and no shadow,
so it stays legible at any launcher size and does not contradict whichever
accent the user picks.

### Semantic — transactions

| Token      | Role                                   |
| ---------- | -------------------------------------- |
| `income`   | Positive amounts, inflow               |
| `expense`  | Negative amounts, outflow              |
| `transfer` | Movement between own accounts, neutral |

These three are **never** used for anything other than transaction direction.
Reusing them for status or category would break the one association the user
learns immediately.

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

Five tabs, matching the five things the app is for:

```
Transactions · Accounts · Budgets · Reports · Settings
```

Transactions is first and is the default route — it is the screen opened many
times a day. Adding a transaction is a primary action in its header, not a
floating button that covers list content.
