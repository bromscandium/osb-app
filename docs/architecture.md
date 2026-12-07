# Architecture

Status: draft. Decisions recorded here were made during the initial design
phase and are expected to be refined during implementation.

## Goals

OSB is a personal finance tracker for Android, written in React Native with
Expo. It is designed around three requirements that shaped every decision
below:

1. **Multi-currency is baseline, not a feature.** The reference dataset holds
   transactions in UAH, EUR, USD, CZK and INR simultaneously.
2. **Bank connectivity must tolerate wildly different capabilities.** Some
   institutions expose a documented API; most expose nothing at all.
3. **Optional AI must never be a precondition.** The app is fully functional
   with no keys, no network and no model.

## Stack

| Concern         | Choice                            | Rationale                                                    |
| --------------- | --------------------------------- | ------------------------------------------------------------ |
| Framework       | React Native + Expo (SDK managed) | Native feel, one codebase, no Android Studio required        |
| Language        | TypeScript, strict                |                                                              |
| Package manager | Bun                               |                                                              |
| Navigation      | expo-router                       | File-based routing, deep links for widgets and notifications |
| Local database  | SQLite via `expo-sqlite`          | Same engine as the reference app, enables direct import      |
| Secrets         | `expo-secure-store`               | Android Keystore-backed                                      |
| Speech          | `expo-speech-recognition`         | New Architecture compatible; wraps the platform recognizer   |

iOS compatibility is written for but **not claimed**: the code avoids
Android-only APIs and uses `Platform.select` where behaviour diverges, but no
iOS build has been tested. See "Platform support" below.

## The database driver

The ledger runs on **op-sqlite built with SQLCipher**, not `expo-sqlite`,
because expo-sqlite cannot open an encrypted file. The flag that turns
SQLCipher on is `"op-sqlite": { "sqlcipher": true }` in `package.json` — a
tracked file, unlike `android/`, which is ignored and would lose the setting
on the next prebuild.

Three things about that driver are easy to get wrong and cost data:

**A path, not a URI.** `expo-file-system` reports a directory as
`file:///…`; op-sqlite wants `/…`. It strips the prefix itself and warns, so
this is a guard rather than a fix, but the guard is cheap and the failure it
guards against — a second, empty database beside the real one — reads as
every transaction having vanished. `lib/db/location.ts` does the conversion
and is tested.

**The version has to match drizzle, not the registry.** op-sqlite 17.2.0
changed `executeRaw` from returning rows to returning
`{ rawRows, columnNames, … }`. `drizzle-orm` 0.45.2 indexes that result as an
array, so on 17 and later the migration journal reads as empty, every
migration re-runs, and the app stops at `CREATE TABLE` on a table that
already exists. 16.2.2 is the last version whose shape drizzle understands;
it supports the same SQLCipher flag and is built against React Native 0.86.
Do not upgrade it without checking `executeRaw` against
`drizzle-orm/op-sqlite/session.js` first.

**16.2.2 is patched for iOS.** Its `install` reached the JSI runtime through
`RCTCxxBridge`, which React Native 0.87 removed, so the iOS build failed to
compile. `patches/@op-engineering%2Fop-sqlite@16.2.2.patch` takes the runtime
from `_bridge` through a one-method protocol, the way op-sqlite 19 does.
Android does not compile that file and is unaffected.

**The update hook fires once per row.** A Bluecoins import writing thousands
of rows would re-run every watching query thousands of times, so
`lib/db/live.ts` coalesces re-runs and `lib/db/changes.ts` hands one native
hook out to many listeners.

**Closing the connection must not unsubscribe anyone.** Those listeners
belong to mounted screens, which drop them in their own cleanup. Clearing
them on close leaves every live query stale after a restore, with no error
to show for it.

`drizzle-orm` ships `useLiveQuery` for expo-sqlite only. Ours has the same
shape, so a call site differs by its import alone.

## Data model

The schema is our own. It is informed by the reference app's structure but
deliberately drops its accumulated legacy (`accountsExtraColumnInt1`,
duplicated budget fields on both category levels, a `smsTableID` primary key
inside the notification table).

### Money representation

**All monetary amounts are stored as signed integers in micro-units.**
The real value is `amount / 1_000_000`.

This matches the reference app and is not an arbitrary choice: micro-units
survive currency conversion without accumulating float error, and integers
compare and sum exactly. Cents would be insufficient — FX conversion of a
small amount rounds visibly at two decimal places.

Expenses are negative, income positive.

```ts
type Micros = number & { readonly __brand: 'Micros' };

const toMicros = (v: number): Micros => Math.round(v * 1_000_000) as Micros;
const fromMicros = (v: Micros): number => v / 1_000_000;
```

The branded type exists to make `amount: 25` fail to compile where
`amount: toMicros(25)` is meant. Every boundary — import, provider, AI tool,
manual entry — converts once, at the edge.

### Fees

Any transaction may carry a fee: `fee` is a positive magnitude in micro-units
of `feeCurrency`, which defaults to the currency of the account the
transaction is booked on (the paying account of an expense, the receiving
account of an income, the source of a transfer) and can be any other.

The fee is frozen at write time like the amount: `feeAccountAmount` holds it
in the account's currency and `feeFxRate` holds the rate from `feeCurrency`
to the base currency, both from the same rate machinery that converts the
amount. A fee in the transaction's own currency reuses the rate entered for
the amount; any other currency uses the rate table.

A fee always comes out of the booking account on top of the amount:

| Transaction           | Booking account | Counter account |
| --------------------- | --------------- | --------------- |
| expense 100, fee 2    | −102            | —               |
| income 1000, fee 50   | +950            | —               |
| transfer 1000, fee 15 | −1015           | +1000           |

Every total that measures wealth subtracts it: the account balance
(`accountAmount − feeAccountAmount`), the carried-in worth and the worth line
of reports (a transfer fee included, since it leaves the ledger), and the
wallet cash flow, where a fee leaves the wallet whenever the booking account
is spendable. Income and expense totals by category do not include fees; the
Fees report panel shows them on their own.

A split transaction has one fee, held on its first part, because the bank
charged it once for the whole payment. Editing any part loads it from the part
that holds it.

Monobank reports `commissionRate` in minor units of the account currency, and
its `amount` already includes it. The provider maps a non-zero commission to
the fee and adds it back to the account-side amount, so amount plus fee still
equals what the bank took.

### Timestamps

Stored as ISO-8601 UTC strings. The importer accepts the reference app's
`yyyy-MM-dd HH:mm:ss.SSS` and `yyyy-MM-dd HH:mm:ss` (both occur in real data)
and normalises on the way in.

### Entities

```
Currency       code, decimals
Account        id, name, type, currency, openingBalance, creditLimit?,
               hidden, archived, externalRef?
AccountType    id, name, group (asset | liability | unaccounted)
Category       id, name, parentId?, icon, color
Budget         id, name?, categoryId?, accountId?, amount, currency, period,
               startsOn, endsOn?, rollover   (no category = every one)
Payee          id, name
Tag            id, name
Transaction    id, type, amount, currency, fxRate, fee?, feeCurrency?, occurredAt,
               accountId, counterAccountId?, categoryId?, payeeId?,
               note?, status, externalId?, source, transferGroupId?
Attachment     id, transactionId, uri, kind
Recurrence     id, transactionTemplate, frequency, interval, endsOn?, ...
Connection     id, providerId, label, createdAt   (credentials in keystore)
```

Differences from the reference schema worth noting:

- **Categories are self-referencing** (`parentId`) rather than three separate
  tables. The reference app hardcodes exactly three levels; a tree costs
  nothing and removes that ceiling.
- **Budgets are their own entity**, not columns duplicated on both the parent
  and child category tables.
- **`externalId` + `source`** on transactions exists so bank sync is
  idempotent — re-running a sync cannot duplicate rows.
- **Attachments are generic**, not photo-specific.

### Import

A one-time importer reads a Bluecoins `.fydb` backup — an ordinary SQLite
database — and maps it onto the schema above. It is the migration path for
existing users and the reason the schema is documented in this detail.

## Bank connectivity

Institutions differ fundamentally in what they expose, so the app talks to all
of them through one interface and lets the methods vary.

```ts
interface AccountProvider {
  readonly id: string; // 'monobank' | 'binance'
  readonly displayName: string;
  readonly fields: readonly CredentialField[];

  fetchAccounts(c: Credentials): Promise<ProviderResult<ExternalAccount[]>>;
  fetchTransactions?(
    c: Credentials,
    account: string,
    range: DateRange,
  ): Promise<ProviderResult<ExternalTx[]>>;
}

interface ExternalTx {
  externalId: string; // stable per provider; drives deduplication
  amount: Micros;
  currency: string;
  occurredAt: string; // ISO-8601 UTC
  description: string;
  merchant?: string;
  mcc?: number;
  pending?: boolean;
  raw: unknown; // kept for debugging and reparsing
}
```

Every provider normalises to `ExternalTx`; nothing downstream knows which bank
a transaction came from. What a provider can do is the set of methods it
declares: one that cannot read a statement omits `fetchTransactions`, and the
sync never asks it for one. Every failure it can report is a `ProviderFailure`,
so an institution that answers nothing useful is a message rather than a crash.

Providers fall into two families:

**Pull** — poll a documented API. Exact data, pure JavaScript, works in Expo
Go. Implemented: Monobank (free personal token, `/personal/client-info` and
`/personal/statement`, 31-day windows) and Binance (read-only key and secret,
HMAC-SHA256 over the query string, 90-day windows for deposits and
withdrawals).

**Push** — derive transactions by parsing OS notifications. Required for
institutions with no public API for individuals: Privat24, A-Bank, Revolut,
Tatra banka, UniCredit. Reading their accounts under PSD2 needs an AISP
licence and an eIDAS certificate, which a personal app cannot hold, so the
notification is the only honest route.

**Coinbase** signs every request with an ES256 JWT, which needs a curve
library and a PKCS#8 PEM parser the app does not carry. It is listed with
`access: 'manual'` rather than as a promise.

Sweeps run from three places: the background task, pull-to-refresh, and the
app becoming active (`useOpenSweep`, at most once every five minutes after the
last sweep, without Monobank patience, so anything slow goes to the backlog).
`sweepConnections` is wrapped in `oneAtATime`, so an overlapping caller joins
the sweep in flight instead of starting a second one. A sync reads only the
accounts whose balance moved (see `specs/contracts/external-tx.md`), so a
manual refresh waits a minute per changed card, not per linked card.

The catalogue that records all this is `features/banks/domain/institutions.ts`.
Each entry carries an `access` of `api`, `notifications` or `manual`, and the
screen renders from that — no institution is offered a connect button it
cannot honour.

### Linking an account

A connection is a row in `connections`. An account carries `connectionId` and
the bank's own `externalId` for it, unique together, which is what makes the
link two-way: the bank screen lists the accounts a connection reported and
which of yours each points at, and an account's own editor shows its
connection. Nothing is recorded for an account that is not linked; the sync
reports how many rows it skipped for that reason.

Idempotency is the `(connection_id, external_id)` unique index on
`transactions`, and the writer uses `onConflictDoNothing`. Re-syncing an
overlapping range writes nothing twice.

### Why notification parsing, and what it costs

Push requires a `NotificationListenerService`, which is a native Android
service. In this project it is a small Expo native module:

```
modules/osb-notices/
├─ android/…/OsbNoticesModule.kt   ← bridge surface
├─ android/…/NoticeListener.kt     ← the service
├─ android/…/NoticeStore.kt        ← the caught-notice buffer
└─ index.ts                        ← typed facade
```

The Kotlin side is deliberately minimal: it emits the raw notification
(`packageName`, `title`, `text`, `postedAt`) and does nothing else. All
parsing, per-bank rules and categorisation live in TypeScript, where they are
easy to change. Native code that never changes is native code that never
breaks the build.

Cost: `NotificationListenerService` does not run under Expo Go. Enabling push
providers requires a real build (`bun run build:apk`), installed once.

## Two builds, told apart by their name

`bun run build:release` is the build for other people: it carries
`armeabi-v7a`, `arm64-v8a` and `x86_64`, so it installs on a 32-bit phone and
on an emulator, and lands as `osb-app-<version>-<codename>-universal.apk`. CI builds this
one. `bun run build:apk` is the build for this machine: `arm64-v8a` only, half
the size, and named `osb-app-<version>-<codename>-arm64.apk` so the two are
never confused. A phone that answers **"not compatible with your device"** was
handed the arm64-only build.

The codename lives in `app.json` under `expo.extra.codename`;
`plugins/with-apk-name.js` writes the naming rule into the generated
`build.gradle`.

**SMS parsing is not implemented and will not be.** Expo exposes no SMS
reading API, and Google Play restricts SMS permissions to apps registered as
the default SMS handler. The path is closed regardless of effort.

A bank notification is far less regular than it first appears. Neither
monobank nor PrivatBank writes a verb — no "Оплата", no "Payment". The
direction is carried by the sign, the card by a mask such as `5*00`, and the
figures that are not the amount (`Бал.`, `Кешбек`, `Комісія`, `Кред. лiмiт`)
sit in the same line.

One reader in `src/lib/providers/notices/read.ts` handles every bank: it takes
the sign, the figure with its symbol or code, a second figure in brackets as
the amount in the account currency, the card mask, and throws away whatever
follows a balance word. `banks.ts` holds only the package list and a default
currency per institution — no bank has patterns of its own.

Every fixture under `tests/unit/providers/` is a notification caught on a
device. A rule nobody has seen fire is a rule nobody can trust.

### Sequencing

Pull providers ship first, under Expo Go. Push providers follow, together with
the move to a development build. The interface above is designed so that this
is an addition, not a refactor.

## Backups, and where they go

A backup is a folder holding `ledger.osb` and, when there are receipts,
`photos.zip`. Both are sealed with the backup password when one is set, and
the sealed file names itself: three magic bytes, a version, and the scrypt
cost it was written at, so the cost can be raised later without stranding an
older copy. `lib/secrets/sealed` is the one implementation.

The automatic copy runs on a rhythm of hours, days or weeks. Android decides
when the app actually wakes, never more often than every fifteen minutes and
never at all after a force stop, so the interval is a floor rather than a
promise, and the screen says so.

**Cloud is one interface with two working implementations.** WebDAV needs
nothing registered anywhere: an address, a username and an app password reach
Nextcloud, ownCloud or any other server, over Basic auth, with `PUT`,
`PROPFIND`, `GET` and `DELETE`. Dropbox takes a token the user generates for
themselves and only ever touches its own folder. Google Drive needs a sign-in
flow the app does not have and is listed saying exactly that.

A copy goes up as one zip — the same bundle the share button makes — and it
goes up already sealed when a backup password exists. Upload follows the
automatic copy, so there is one schedule, not two.

## The assistant

Three vendors, one file each, behind one `ask()`: Gemini, OpenAI and
Anthropic. The key is the user's own, read from the keystore at the moment of
asking. Nothing leaves the device until a button is pressed.

**Writing a transaction** hands the model the category and account ids it is
allowed to use, and then discards any id it invents anyway. The reply is
validated before it is shown — a non-positive amount, a currency that is not
three letters, a date that does not parse each fall back or fail. Nothing is
written: the reply opens the ordinary editor prefilled through
`features/transactions/domain/prefill`, the same seam a parsed notification
uses.

**Answering a question** sends a digest, not the ledger: the period, the two
totals, and what went to each category, already converted to the base
currency. No payee, no note, no account, no single transaction. The screen
lists exactly that.

## Home-screen widgets

Widgets are rendered by `react-native-android-widget` from React components in
`src/features/widgets/`, driven by a single `widgetTaskHandler` that branches on
`props.widgetInfo.widgetName`. Each widget is declared once in the plugin block
in `app.json`; `expo prebuild` generates the receiver, the provider XML and the
manifest entry from it, so nothing under `android/` is edited by hand.

Two ship, and neither reads the ledger:

- **QuickAdd** — a "+" that opens `osb://transaction/new`.
- **Assistant** — opens `osb://ai`, where a sentence becomes a transaction.

Both read nothing, so there is no figure to protect and demanding the lock is
a preference rather than a rule. `security.widgetLock` decides whether the tap
lands on the screen it asked for or on the lock screen first.

A widget that showed a balance would be a different matter — it sits outside
the lock, and a phone face-up on a table would show its owner's balance to the
room. That is why neither of these reads anything.

The handler runs headless, without the React tree, so it cannot reach zustand
or a live query. Anything it needs comes from SecureStore or a direct database
read.

## Platform support

The codebase targets Android. iOS compatibility is maintained defensively —
Expo SDK modules over Android-only libraries, `SafeAreaView` from the start,
`Platform.select` at every divergence, a populated `ios` section in
`app.json` — but **no iOS build has ever been produced or tested**, because
doing so requires hardware not available to the project. iOS support is
therefore not advertised. Should a Mac or iPhone become available, the
groundwork is in place.

## Repository layout

```
app/                 expo-router routes
components/          presentational components
features/            feature modules (transactions, budgets, reports, ai)
lib/
  db/                schema, migrations, queries
  money/             Micros type and conversion
  providers/         AccountProvider implementations, notification parsing
  cloud/             CloudProvider implementations (WebDAV, Dropbox)
  ai/                one file per vendor over one ask() interface
modules/             Expo native modules (Kotlin)
docs/                this documentation
```

## Attribution

OSB's data model was informed by studying Bluecoins, a closed-source Android
budget app, in order to build an importer and to learn from its structure. No
code was copied. See the README for the full statement.

## Release build size

A debug-shaped release APK was 111 MB. Two settings bring it to 38.7 MB:

- `reactNativeArchitectures=arm64-v8a` — the four-architecture default ships
  `x86` and `x86_64`, which only emulators run. That is 47 MB of the 85 MB of
  native libraries, dead weight on every phone.
- `android.enableMinifyInReleaseBuilds` and `enableShrinkResourcesInReleaseBuilds`
  — both default to false. R8 cuts the dex from 42 MB to 15.8 MB.

Both live in `plugins/with-release-size.js`, not in `android/gradle.properties`.
That directory is generated and gitignored, so anything written there survives
only on the machine that wrote it.

R8 renames classes and drops what it believes unreachable, so a build that
succeeds proves nothing; the app has to be launched and its native surfaces
exercised. Verified on a device: it starts and runs clean.

A store release needs an AAB rather than an APK. Play then delivers each device
only its own architecture, and 32-bit phones stay supported without the app
carrying every architecture at once.

## The splash screen follows the chosen icon

The splash is drawn by the system from the theme on the activity that was
launched, before any JavaScript exists, so it cannot be changed at runtime.
It can be chosen at build time per icon: `plugins/with-splash-variants.js`
writes one style per icon variant, carrying that icon's background colour, and
puts it on the matching `activity-alias`. Choosing an icon starts that alias,
and the system shows its splash.

Two things follow from where the splash comes from. Launching from anywhere
other than the icon — a notification, a deep link — starts `MainActivity`
directly and shows the default splash. And every colour has to exist in
resources at build time; nothing here can follow a colour picked at runtime.

**Mod order is last-registered-first.** `withMod` runs its own action and then
calls the one registered before it, so a plugin listed later in `app.json` runs
_earlier_. `with-splash-variants` must therefore be listed **before**
`expo-alternate-app-icons`, or it looks for aliases that do not exist yet.

## Alternate icons never touch MainActivity

`.MainActivity` stays enabled for the life of the install. It is the only
component carrying the `osb://` and `exp+osbapp` `VIEW` filters, and every
alias targets it, so disabling it would take the deep links, the widget and the
launcher entry with it — and leave no way back in to choose another icon.

`plugins/with-icon-aliases.js` moves the `MAIN`/`LAUNCHER` filter off
`MainActivity` onto an alias of its own, `.MainActivityIconDefault`. Every icon
is then an alias among equals, and `modules/osb-icons` enables exactly one of
them and disables the rest. It must run after the icon plugin — which, mods
being last-registered-first, means it is listed **before** it in `app.json`.

## Telling a person something

`NoticeProvider` is the only way the app speaks. It picks the channel itself: a
toast while the app is in the foreground, a system notification when it is not.
Two separate paths existed before it — the toast and a scheduled reminder — and
they knew nothing of each other.

`lib/notify/local` holds the mechanism: one permission request, one channel,
and the two shapes a notification takes — now, or at a date.

A budget speaks when it crosses a line and not again until the line changes.
`freshAlerts` compares the stage each budget is in against the stage it was
last seen in, so an already-broken budget stays quiet and one that falls back
under is free to warn again.
