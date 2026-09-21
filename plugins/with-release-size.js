const { withGradleProperties } = require('@expo/config-plugins');

const SETTINGS = {
  reactNativeArchitectures: 'armeabi-v7a,arm64-v8a,x86_64',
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
