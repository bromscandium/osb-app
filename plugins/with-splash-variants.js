const {
  withAndroidManifest,
  withAndroidStyles,
  AndroidConfig,
} = require('@expo/config-plugins');

const BASE = 'Theme.App.SplashScreen';
const DEFAULT_ALIAS = '.MainActivityIconDefault';

const variantsFrom = (config) => {
  const entry = (config.plugins ?? []).find(
    (plugin) =>
      Array.isArray(plugin) && plugin[0] === 'expo-alternate-app-icons',
  );

  return Array.isArray(entry) && Array.isArray(entry[1]) ? entry[1] : [];
};

const styleName = (name) => `${BASE}.${name}`;

const withVariantStyles = (config, variants) =>
  withAndroidStyles(config, (styles) => {
    const resources = styles.modResults.resources;
    resources.style = resources.style ?? [];

    for (const variant of variants) {
      const background = variant.android?.backgroundColor;
      if (!background) continue;

      const name = styleName(variant.name);
      if (resources.style.some((style) => style.$.name === name)) continue;

      resources.style.push({
        $: { name, parent: BASE },
        item: [
          {
            $: { name: 'windowSplashScreenBackground' },
            _: background,
          },
        ],
      });
    }

    return styles;
  });

const withVariantThemes = (config) =>
  withAndroidManifest(config, (manifest) => {
    const application = AndroidConfig.Manifest.getMainApplicationOrThrow(
      manifest.modResults,
    );

    for (const alias of application['activity-alias'] ?? []) {
      const name = alias.$['android:name'] ?? '';
      if (
        !name.startsWith('.MainActivity') ||
        name === '.MainActivity' ||
        name === DEFAULT_ALIAS
      ) {
        continue;
      }

      alias.$['android:theme'] =
        `@style/${styleName(name.slice('.MainActivity'.length))}`;
    }

    return manifest;
  });

const withSplashVariants = (config) => {
  const variants = variantsFrom(config);

  return withVariantThemes(withVariantStyles(config, variants));
};

module.exports = withSplashVariants;
