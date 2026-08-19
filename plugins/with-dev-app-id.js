const {
  withAndroidManifest,
  withAppBuildGradle,
} = require('@expo/config-plugins');

const DEBUG_BLOCK = /( {8}debug \{\n)(?! {12}applicationIdSuffix)/;

const DEBUG_EXTRAS = `            applicationIdSuffix '.dev'
            manifestPlaceholders = [appLabel: "OSB dev", appScheme: "osb.dev"]
`;

const RELEASE_BLOCK = /( {8}release \{\n)(?! {12}manifestPlaceholders)/;

const RELEASE_EXTRAS = `            manifestPlaceholders = [appLabel: "OSB", appScheme: "osb"]
`;

const withGradle = (config) =>
  withAppBuildGradle(config, (gradle) => {
    let contents = gradle.modResults.contents;
    const [, buildTypes] = contents.split('    buildTypes {');

    if (buildTypes && !buildTypes.includes('applicationIdSuffix')) {
      const head = contents.slice(0, contents.indexOf('    buildTypes {'));
      const tail = contents
        .slice(contents.indexOf('    buildTypes {'))
        .replace(DEBUG_BLOCK, `$1${DEBUG_EXTRAS}`)
        .replace(RELEASE_BLOCK, `$1${RELEASE_EXTRAS}`);

      contents = head + tail;
    }

    gradle.modResults.contents = contents;

    return gradle;
  });

const withLabel = (config) =>
  withAndroidManifest(config, (manifest) => {
    const [application] = manifest.modResults.manifest.application ?? [];

    if (application) application.$['android:label'] = '${appLabel}';

    const scheme = config.scheme;

    for (const activity of application?.activity ?? []) {
      for (const filter of activity['intent-filter'] ?? []) {
        for (const data of filter.data ?? []) {
          if (data.$?.['android:scheme'] === scheme) {
            data.$['android:scheme'] = '${appScheme}';
          }
        }
      }
    }

    return manifest;
  });

module.exports = (config) => withLabel(withGradle(config));
