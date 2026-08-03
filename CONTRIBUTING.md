# Contributing to OSB

Thanks for your interest in OSB. This document explains how the repository is
organised and what is expected from a contribution.

## Branching model

```
main                 ← protected, release-only
 └── develop         ← default branch, integration
      └── feature/*  ← your work happens here
```

- **`main`** is protected. It accepts pull requests **only from `develop`**.
  A CI check (`main-source-guard`) enforces this — a PR opened against `main`
  from any other branch fails automatically.
- **`develop`** is the default branch and the integration target. Open your
  pull requests here.
- Working branches are cut from `develop` and named by prefix:

| Prefix            | Use for                                         |
| ----------------- | ----------------------------------------------- |
| `update/<topic>`  | large, long-running changes spanning many areas |
| `feature/<topic>` | a single new capability                         |
| `fix/<topic>`     | a bug fix                                       |
| `chore/<topic>`   | tooling, dependencies, housekeeping             |
| `docs/<topic>`    | documentation only                              |

Direct pushes to `main` are rejected by a repository ruleset. Force pushes and
branch deletion are disabled on `main`.

## Development setup

The project uses [Bun](https://bun.sh) as its package manager and runtime.
npm, yarn and pnpm are not used.

```bash
bun install
bunx expo start
```

Open the app on a device with Expo Go, or with a development build if you are
working on native modules.

## Secrets and API keys

**Never commit an API key, token or credential — not even a personal one, not
even temporarily.**

Anything shipped inside an APK is trivially extractable: an APK is a zip
archive, and `strings.xml` can be read with a single `grep` after unpacking.
Obfuscation does not change this.

OSB is therefore **bring-your-own-key (BYOK)**. Optional cloud AI features read
their key from the device keystore at runtime, where the user enters it in
Settings. No build of this app ever contains a key.

For CI, use EAS Secrets or environment variables. `.env` files are gitignored.

## Commit messages

Use [Conventional Commits](https://www.conventionalcommits.org/):

```
feat: add monobank statement provider
fix: accept transaction dates without milliseconds
chore: bump expo sdk
docs: describe the AI permission scopes
```

## Language

All code, comments, documentation, commit messages and issue discussion are
written in **English**.

## Pull requests

- Keep pull requests focused on one change.
- Explain _why_ the change is needed, not only what it does.
- Make sure `bunx tsc --noEmit` passes before requesting review.
- Update documentation in `docs/` when behaviour changes.

## Code of Conduct

Participation in this project is governed by the
[Code of Conduct](CODE_OF_CONDUCT.md).
