# Contract: logging and diagnostics

- **Status:** implemented
- **Owners:** every module that logs ↔ the diagnostics file a person exports
- **Supersedes:** ad hoc `console.log` probes

## Summary

OSB keeps a small diagnostics log on the phone so a failure in the background
task, a bank sweep or an import can be explained after the fact. The log leaves
the phone only when the person exports it from **About → Diagnostics**. The
file is read by a human who is not the owner of the data, so what may be
written to it is a contract, not a habit.

## Shape

```ts
// canonical source: src/lib/log/index.ts
type LogLevel = 'debug' | 'info' | 'warn' | 'error';
type LogNamespace =
  'app' | 'bg' | 'bank' | 'db' | 'import' | 'notify' | 'perf' | 'ui';

const log = logger('bg');
log.info('stage.banks', { runId, synced: 2, written: 14, failed: 0 });
```

A field value is a `string`, `number` or `boolean`. A `Micros` value is a type
error. A line reads:

```
2026-10-28T10:00:00.000Z INFO  bg stage.banks runId=0fa3c1 synced=2 written=14 failed=0
```

## What may be logged

- Event names, written in the code as literals.
- Counts, durations in milliseconds, booleans, run ids.
- Provider ids (`monobank`), failure kinds (`unauthorized`, `rate-limited`),
  error **names** (`TypeError`), never error messages.
- Screen routes, with a dynamic segment kept as its placeholder, and timings.

## What the person did

The `ui` namespace records the path through the app so a report can be
replayed step by step. It is written by `src/lib/log/ui.ts` and the back
handler, never by a screen.

| Event                             | Level | Fields                                                                                                                                                        |
| --------------------------------- | ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ui.screen`                       | info  | `screen` — the expo-router segments without groups, a dynamic segment kept as its placeholder (`/transaction/[id]`)                                           |
| `ui.back`                         | info  | `source` (`hardware`, `gesture`, `header`), `keyboard` (`open`, `justClosed`, `closed`), `outcome` (`keyboard`, `sheet`, `handled`, `page`, `app`, `ignored`) |
| `ui.sheet.open`, `ui.sheet.close` | debug | `screen`                                                                                                                                                      |
| `ui.tap`                          | debug | `kind` (`button`, `icon`, `square`, `press`, `segment`, `switch`, `chip`), `screen`, `label`                                                                  |
| `ui.row`                          | debug | `list`, `screen`, `row` — the 1-based position, `0` when the caller passed none                                                                               |

The privacy rule for a tap: `label` is the i18n **key** whose value in the
active language equals the visible label, else the control's icon name, else
the literal `custom`. Text that is not an exact translation value never
reaches the log, so a category called "Groceries" or an account named after a
person logs as `custom`. The value-to-key map is built once per language from
the loaded i18next bundle. A row logs its position and never its content.

```
2026-11-06T09:00:00.000Z INFO  ui ui.screen screen=/
2026-11-06T09:00:02.000Z DEBUG ui ui.tap kind=icon screen=/ label=Plus
2026-11-06T09:00:02.100Z INFO  ui ui.screen screen=/quick-add
2026-11-06T09:00:04.000Z DEBUG ui ui.sheet.open screen=/quick-add
2026-11-06T09:00:05.000Z DEBUG ui ui.row list=picker screen=/quick-add row=3
2026-11-06T09:00:05.050Z DEBUG ui ui.sheet.close screen=/quick-add
2026-11-06T09:00:07.000Z INFO  ui ui.back source=gesture keyboard=closed outcome=page
```

The levels are labels; every line goes to the ring. A line costs a map lookup
and a string join, and the ring and the 256 KB cap bound the volume.

## What is never logged

- Amounts, balances, rates applied to a person's money.
- Notes, payees, merchants, account, category or tag names.
- Notification text, AI prompts and replies.
- Tokens, keys, passwords, credentials of any kind.
- File paths or URIs, and `JSON.stringify` of any object.

A scrub pass replaces long digit runs (`[digits]`), IBANs (`[iban]`),
token-shaped strings (`[token]`) and emails (`[email]`) in every event and
value. It is a second defence; the first is not passing the data at all.

## Storage

- An in-memory ring of the last 500 lines.
- `src/lib/log/sink.ts` is the only module that writes the file and the only
  `src/` module allowed to touch `console` (it mirrors lines to the console in
  development). ESLint enforces `no-console` everywhere else.
- Files: `<document directory>/logs/osb.log`, rotated to `osb.1.log` once it
  would pass 256 KB. At most two files exist.
- The ring is flushed every 30 seconds, when the app leaves the foreground,
  at the end of every background task run, and before an export.

## Export

About → Diagnostics offers two actions:

1. **Send by email** — the mail composer with the file attached, no
   recipient, subject `OSB diagnostics <version>`. Without a mail app the
   share sheet opens instead.
2. **Save to Downloads** — the same folder mechanism as backups
   (`src/features/data/domain/destination.ts`).

The exported file starts with the app version and build, the Android version
and the device model, then the previous and current log files.

## Invariants

- No log call passes data from the list of what is never logged.
- The file never grows past two files of 256 KB.
- Nothing is sent anywhere without the person choosing an export action.

## Acceptance criteria

- [x] `Micros` is rejected as a field at compile time.
- [x] Unit tests cover the line format, the scrub pass, the ring and the
      rotation decision.
- [x] `no-console` is an error in `src/` outside the sink.
