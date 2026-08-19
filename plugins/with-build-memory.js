const { withGradleProperties } = require('@expo/config-plugins');

const LIMITS = {
  'org.gradle.jvmargs': '-Xmx4096m -XX:MaxMetaspaceSize=1024m',
  'org.gradle.workers.max': '4',
  'kotlin.daemon.jvmargs': '-Xmx2048m',
  'org.gradle.parallel': 'true',
  'org.gradle.caching': 'true',
};

const withBuildMemory = (config) =>
  withGradleProperties(config, (gradle) => {
    for (const [key, value] of Object.entries(LIMITS)) {
      const existing = gradle.modResults.find(
        (entry) => entry.type === 'property' && entry.key === key,
      );

      if (existing) existing.value = value;
      else gradle.modResults.push({ type: 'property', key, value });
    }

    return gradle;
  });

module.exports = withBuildMemory;
