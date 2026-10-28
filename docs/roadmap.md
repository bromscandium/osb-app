# Roadmap

Ideas agreed for later. None of them is in progress; each becomes its own
branch off `develop` when its turn comes.

The order below is the order of work: each step is useful on its own and needs
no server until the last one.

## 1. Sharing a transaction

A transaction can be sent to someone so they see it as it stands now — for
example a debt recorded on a debts account, sent to the friend who owes it.

- Before sending, the owner chooses what the other person sees: amount, date,
  items and their prices, note, the split. Accounts, categories, tags and
  anything else stay hidden unless picked.
- It goes out in one of three shapes, none of which needs a server:
  - **PDF** — a formatted receipt anyone can open, OSB or not.
  - **OSB file** — the same, but another OSB opens it with one tap and records
    its own side as a transaction.
  - **Link** — the data is encoded in the link after `#` and a static page
    (e.g. GitHub Pages) renders it in the browser. Nothing is stored anywhere;
    the link shows the state at the moment it was sent and does not update.

## 2. Temporary shared accounts, locally

A trip or a party kept on one phone: the participants are names, the app works
out each share and who owes whom. In the personal ledger it is one entry with
the split inside. Shared out with the same PDF / OSB file / link as above.

## 3. Shared ledgers online

Two kinds of profile:

- **Personal** — the local ledger the app has today. Only its owner sees it.
- **Online** — a shared ledger. An admin creates it and invites other people.

An online ledger comes in two kinds:

- **Ongoing** — a standing shared account, for example a company or a
  household: what was spent, by whom, month after month.
- **Temporary** — one event with an end: a trip, a party.

### How a shared expense reaches the personal ledger

A shared ledger shows up in the personal one as a single entry, for example
"Trip to the Maldives". Opening it shows the transactions inside and the split:
who owed how much and who has paid.

The shared side holds only the receipt and the shares — what each person owes
and whether it is settled. Which account anyone paid from is never shared. Each
person marks that in their own personal ledger, for their own share, and nobody
else sees it.

### Open questions

- An online ledger needs a server or a sync service. The app is local-first with
  no backend today, so this is the first feature that brings one in.
- The leanest way: no backend of our own. The ledger's key is created on the
  admin's phone and handed to members with the invite (QR or link). Every
  record is encrypted on the phone before it is stored in a ready-made sync
  store — a shared Dropbox or WebDAV folder, or a free Firebase / Supabase
  tier. The store only ever holds encrypted bytes it cannot read.
- Settling up: whether the app only records who owes whom, or also suggests the
  fewest transfers that clear the debts.

## Later: spreading an expense over a period

One payment counted across a span of time: a yearly subscription paid once but
shown as a monthly share in reports and budgets, or a large purchase spread over
the months it is used.

## iOS

The owner moves to an iPhone 14, so the app has to run on iOS as well. It stays
one codebase — Expo and React Native build both platforms from the same
TypeScript — but several pieces are Android-only today and need an iOS
counterpart or an honest absence:

- **Building and signing.** iOS builds need Xcode on a Mac, or EAS Build in
  the cloud from this Linux machine. Installing on a real iPhone needs an Apple
  Developer account (paid yearly) for signing; TestFlight is the way to put a
  build on the phone without the App Store.
- **Native modules written for Android only** — `modules/osb-back` (predictive
  back), `osb-notices` (reading bank notifications), `osb-build` (build facts on
  the About page), `osb-icons` (alternate icons): each needs a Swift side or a
  platform check.
- **Reading bank notifications is impossible on iOS** — Apple gives no app
  access to other apps' notifications. On iPhone the replacement is **Apple Pay
  through Shortcuts**: the Shortcuts app has a personal automation triggered by a
  Wallet transaction (tapping a card in Wallet). It hands over the merchant, the
  amount and the card, and runs without asking. The shortcut passes them into
  OSB — through an App Intent the app exposes, or an `osb://` deep link — and OSB
  writes a draft, the same way the Android notification reader does. It only sees
  payments made with Apple Pay; card-number and online payments still come from
  bank APIs (Monobank, Binance) or statement import.
- **The home-screen widget** is a separate WidgetKit extension written in
  SwiftUI; the Android widget does not carry over.
- **Back gesture** — iOS has its own edge swipe; the custom slide built for
  Android's predictive back must not fight it.
- **Everything else** — the ledger, SQLite, reports, assistant, backups,
  secure storage (Keychain instead of Keystore) — works on iOS with little or
  no change, but each screen has to be checked on the device.
