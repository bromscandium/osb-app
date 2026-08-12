/# Store metadata

Google Play listing text, in the layout `fastlane supply` expects, so the
listing is reviewed in pull requests rather than edited by hand in the console.

```
fastlane/metadata/android/
  en-US/            Play locale code for English (United States)
  uk/               Play locale code for Ukrainian
    title.txt               ≤ 30 characters
    short_description.txt   ≤ 80 characters
    full_description.txt    ≤ 4000 characters
    changelogs/<versionCode>.txt   ≤ 500 characters
```

The changelog file is named after `expo.android.versionCode` in `app.json`, not
after the version string. Bump both together.

`tests/unit/store-metadata.test.ts` enforces the limits and checks that both
locales stay in step, because Play rejects the upload rather than truncating.

## Not in this folder

**Screenshots and the feature graphic** are binary and belong in a release, not
in the repository. Play requires at least two phone screenshots (16:9 or 9:16,
minimum 320 px on the short side) and a 1024×500 feature graphic.

**The privacy policy** is required by Play and lives at
[`docs/privacy-policy.md`](../docs/privacy-policy.md). The console needs a URL,
so point it at the rendered file on GitHub.

## Data safety form

Answers to give in the Play Console, matching the policy:

- Does your app collect or share user data? — **No**
- Is all user data encrypted in transit? — Not applicable, nothing is sent
- Do you provide a way to request data deletion? — Data never leaves the device;
  uninstalling removes it
