const { withAndroidManifest, AndroidConfig } = require('@expo/config-plugins');

const DEFAULT_ALIAS = '.MainActivityIconDefault';

const isLauncherFilter = (filter) =>
  (filter.category ?? []).some(
    (category) =>
      category.$['android:name'] === 'android.intent.category.LAUNCHER',
  );

const withIconAliases = (config) =>
  withAndroidManifest(config, (manifest) => {
    const application = AndroidConfig.Manifest.getMainApplicationOrThrow(
      manifest.modResults,
    );

    const main = (application.activity ?? []).find(
      (activity) => activity.$['android:name'] === '.MainActivity',
    );

    if (!main) return manifest;

    const filters = main['intent-filter'] ?? [];
    const launcher = filters.filter(isLauncherFilter);

    if (launcher.length === 0) return manifest;

    main['intent-filter'] = filters.filter(
      (filter) => !isLauncherFilter(filter),
    );

    const aliases = application['activity-alias'] ?? [];

    application['activity-alias'] = [
      ...aliases.filter((alias) => alias.$['android:name'] !== DEFAULT_ALIAS),
      {
        $: {
          'android:name': DEFAULT_ALIAS,
          'android:enabled': 'true',
          'android:exported': 'true',
          'android:icon': '@mipmap/ic_launcher',
          'android:roundIcon': '@mipmap/ic_launcher_round',
          'android:targetActivity': '.MainActivity',
          'android:theme': '@style/Theme.App.SplashScreen',
        },
        'intent-filter': launcher,
      },
    ];

    return manifest;
  });

module.exports = withIconAliases;
