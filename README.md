# OSB — Open Source Budget App

[![License: MIT](https://img.shields.io/badge/License-MIT-14B8A6.svg)](LICENSE)
[![Platform](https://img.shields.io/badge/platform-Android-3DDC84.svg)](https://github.com/bromscandium/osb-app)
[![Expo SDK](https://img.shields.io/badge/Expo-SDK%2057-000020.svg)](https://expo.dev)

A personal finance tracker for Android, built with React Native and Expo.
Maintained by [bromscandium](https://github.com/bromscandium).

> **Status: early development.** The app is being built in the open and is not
> yet usable. Follow `develop` for progress.

## Why this exists

Good budget apps for Android already exist. The ones that are pleasant to use
are closed source, and the features they lack are exactly the ones that matter
most day to day:

- **Real bank connectivity.** Existing apps derive transactions by parsing the
  text of push notifications — roughly two hundred hand-tuned parsers that the
  user has to configure per bank, one at a time. Where a bank publishes an
  actual API, OSB uses it and gets exact data instead of guesses.
- **Frictionless cash entry.** Bank spending records itself. Cash does not, and
  the effort of typing it in is why it goes untracked. OSB accepts voice and
  natural language for this, with the transcription happening on-device.
- **A data model without a decade of accumulated legacy**, and an importer so
  that switching costs nothing.

## Features

Planned for the first release:

- Accounts, categories, budgets and reports with **full multi-currency support**
- **Bank sync** through a provider interface — Monobank, Coinbase and OKX via
  their APIs; other institutions through notification parsing
- **Voice and natural-language entry**, on-device transcription
- **Optional AI queries** — bring your own key, disabled by default
- **Import from Bluecoins** `.fydb` backups
- Recurring transactions and reminders, receipt attachments, home screen widgets

## Privacy

- Financial data is stored locally in SQLite, inside the app sandbox.
- **No API key ships in any build.** Cloud features are bring-your-own-key;
  keys live in the Android Keystore.
- With no keys configured, the app makes no network requests with user data.
- Voice is transcribed on-device. **Audio is never transmitted.**

See [SECURITY.md](SECURITY.md) for the full threat model, including what OSB
does _not_ protect against.

## Documentation

- [Architecture](docs/architecture.md) — data model, provider interface, layout
- [Conventions](docs/conventions.md) — naming, layering, component taxonomy
- [Design system](docs/design.md) — colour, typography, spacing, motion
- [Packages](docs/packages.md) — every dependency and why it is here
- [Testing](docs/testing.md) — what is covered and why
- [AI and voice](docs/ai.md) — the three tiers, scopes, BYOK
- [File formats](docs/file-formats.md) — `.osb`, JSON, CSV, Bluecoins import
- [Boundary contracts](specs/) — binding cross-layer shapes
- [Privacy policy](docs/privacy-policy.md) — what leaves the device, and when
- [Store metadata](fastlane/README.md) — Play listing text, reviewed in pull requests
- [Contributing](CONTRIBUTING.md) — branching model and setup

## Development

Requires [Bun](https://bun.sh).

```bash
bun install
bunx expo start
bun test
```

## Acknowledgements

OSB was inspired by **Bluecoins**, a closed-source Android budget app. Its
database was studied in order to build an import path for existing users, and
its structure informed parts of the design — particularly the decision to store
monetary amounts as integer micro-units rather than as floating point.

**No code was copied.** OSB is an independent implementation on a different
stack, with its own schema and its own interface.

This project is not affiliated with, associated with, authorised by, endorsed
by, or in any way officially connected to the developers of Bluecoins.

Notification formats were understood with the help of
[zenmoney/sms-formats](https://github.com/zenmoney/sms-formats), a
community-maintained collection of bank SMS and push formats covering some 730
banks. That repository carries no licence, so nothing in it is copied here —
neither its patterns nor its example texts. It was read to learn what a bank
notification actually looks like; every pattern and every test fixture in OSB
was written from notifications caught on a device.

## License

[MIT](LICENSE)
