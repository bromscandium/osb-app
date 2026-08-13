const { withGradleProperties } = require('@expo/config-plugins');

const SETTINGS = {
  reactNativeArchitectures: 'arm64-v8a',
  'android.enableMinifyInReleaseBuilds': 'true',
  'android.enableShrinkResourcesInReleaseBuilds': 'true',
};

const withReleaseSize = (config) =>
  withGradleProperties(config, (gradle) => {
    for (const [key, value] of Object.entries(SETTINGS)) {
      const existing = gradle.modResults.find(
        (entry) => entry.type === 'property' && entry.key === key,
      );

      if (existing) existing.value = value;
      else gradle.modResults.push({ type: 'property', key, value });
    }

    return gradle;
  });

module.exports = withReleaseSize;
