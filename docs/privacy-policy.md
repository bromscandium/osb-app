# Privacy Policy

**Effective date:** 2026-08-03
**Application:** OSB — Open Source Budget (`com.bromscandium.osbapp`)
**Maintainer:** bromscandium

## Summary

OSB does not collect, transmit or sell your data. Your financial records are
stored on your device and go nowhere unless you explicitly configure a feature
that sends them somewhere.

This is verifiable rather than promised: the source is public at
https://github.com/bromscandium/osb-app.

## What is stored, and where

All accounts, transactions, categories, budgets, tags and settings are stored in
a local SQLite database inside the application's private directory. The Android
sandbox prevents other installed apps from reading it.

Credentials — bank API tokens and the optional AI key — are stored in the
Android Keystore through `expo-secure-store`, not in the database.

## What is collected

**Nothing.** OSB has no analytics, no crash reporting, no advertising
identifiers and no user accounts. There is no server operated by this project.

## When data leaves the device

Only in these cases, all of which you initiate:

1. **Bank synchronisation.** If you connect a bank, the app contacts that
   bank's API using the token you supplied, to fetch your own statement. The
   token and the returned data stay on the device.
2. **Optional AI features.** If you add your own API key, the text of the
   question you ask is sent to that provider (for example Google) so it can be
   answered. This is off unless you add a key. Your database is never uploaded;
   only the relevant question and the figures needed to answer it are sent.
3. **Backups and exports.** A backup or export file is written wherever you
   choose to put it. If you place it in cloud storage, that storage provider's
   policy applies to it from then on.

Voice input is transcribed by the Android speech recogniser on your device.
**Audio is never transmitted by OSB.**

## Permissions

| Permission      | Why                                                           |
| --------------- | ------------------------------------------------------------- |
| `RECORD_AUDIO`  | Voice entry of transactions. Requested only when you use it.  |
| `USE_BIOMETRIC` | Unlocking the app with a fingerprint, if you enable app lock. |
| `INTERNET`      | Bank synchronisation and optional AI, both off by default.    |

OSB explicitly **blocks** `READ_SMS`, `RECEIVE_SMS` and `READ_CONTACTS` in its
manifest. It does not read your messages or your contacts, and cannot be made
to.

## Children

OSB is not directed at children and collects no data from anyone.

## Changes

Material changes to this policy will be published in this file and noted in the
release changelog. The file's history is public.

## Contact

77798518+bromscandium@users.noreply.github.com
