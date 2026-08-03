# Security Policy

## Reporting a vulnerability

Please **do not** open a public issue for security problems.

Report vulnerabilities privately through
[GitHub Security Advisories](https://github.com/bromscandium/osb-app/security/advisories/new),
or by email to `77798518+bromscandium@users.noreply.github.com`.

Include:

- a description of the issue and its impact
- steps to reproduce
- the app version and Android version you tested on

You can expect an initial response within 7 days.

## Supported versions

OSB is pre-release software. Only the latest release receives security fixes.

## Threat model

OSB stores personal financial data locally on the device. Understanding what it
does and does not protect against matters more than a version table.

### What OSB protects

- **Financial data stays on the device.** The local SQLite database is stored in
  the app's private directory, which the Android sandbox makes inaccessible to
  other installed applications.
- **Credentials are kept in the platform keystore.** Bank API tokens and the
  optional Gemini API key are written to `expo-secure-store`, backed by the
  Android Keystore, not to preferences or plain files.
- **No key is embedded in any build.** OSB is bring-your-own-key. There is no
  credential inside the APK to extract.
- **Nothing is sent anywhere by default.** With no keys configured, the app
  performs no network requests with user data.

### What OSB does not protect against

- **A rooted or compromised device.** Root access defeats the Android sandbox
  and the keystore. Anyone with root on the device can read the database.
- **The user's own keys.** In a BYOK design the key belongs to the user, who
  can always retrieve it. This is by design.
- **Cloud AI providers.** If the user configures a Gemini API key, the text of
  their natural-language queries is sent to Google. Voice is transcribed
  on-device and audio is never transmitted, but transcribed text sent as a query
  is subject to the provider's data policy. Features that transmit data are
  clearly marked in the UI and are disabled unless a key is present.
- **Device backups.** Data included in Android backups leaves the sandbox and is
  governed by the backup destination's protections.
