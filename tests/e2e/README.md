# End-to-end flows

Maestro drives an installed build. Nothing here runs under `bun test` or Jest.

```bash
curl -fsSL https://get.maestro.mobile.dev | bash
bun run build:apk
adb install -r android/app/build/outputs/apk/release/app-release.apk
maestro test tests/e2e/config.yaml
```

A single flow:

```bash
maestro test tests/e2e/flows/add-transaction.yaml
maestro studio          # record and inspect selectors against the live app
```

## What each flow covers

| Flow                       | What it proves                                           |
| -------------------------- | -------------------------------------------------------- |
| `smoke.yaml`               | every destination in the drawer and the tab bar opens    |
| `add-transaction.yaml`     | the amount pad computes, the form saves, the row appears |
| `filter-transactions.yaml` | search narrows, a type filter excludes, reset restores   |
| `switch-language.yaml`     | a chosen language applies and survives a restart         |
| `widget-deep-link.yaml`    | `osb://transaction/new?from=widget` opens the form       |

## Constraints

Selectors are the visible English strings, so the app must be on English when
a flow starts — `switch-language.yaml` restores it as its last step. Anything
that cannot be addressed by its visible text is addressed by its accessibility
label, which is why `EntityRow`, the drawer button and the amount keys carry
one.

Navigation goes through the drawer, never the bottom tabs. Which tabs appear is
a user preference, so a flow that taps one is a flow that fails on somebody
else's phone.

`launch.yaml` does not assert which screen it lands on. Android restores the
last route, so the app may open anywhere; every flow navigates from wherever it
finds itself.

None of these run in CI. They need a device or an emulator, and the release
APK is signed with a keystore that is not in the repository.
