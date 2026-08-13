const { withAndroidManifest, AndroidConfig } = require('@expo/config-plugins');

const isViewFilter = (filter) =>
  (filter.action ?? []).some(
    (action) => action.$['android:name'] === 'android.intent.action.VIEW',
  );

const withAliasDeepLinks = (config) =>
  withAndroidManifest(config, (manifest) => {
    const application = AndroidConfig.Manifest.getMainApplicationOrThrow(
      manifest.modResults,
    );

    const main = (application.activity ?? []).find(
      (activity) => activity.$['android:name'] === '.MainActivity',
    );

    const links = (main?.['intent-filter'] ?? []).filter(isViewFilter);
    if (links.length === 0) return manifest;

    for (const alias of application['activity-alias'] ?? []) {
      const filters = alias['intent-filter'] ?? [];

      alias['intent-filter'] = [
        ...filters.filter((filter) => !isViewFilter(filter)),
        ...links,
      ];
    }

    return manifest;
  });

module.exports = withAliasDeepLinks;
