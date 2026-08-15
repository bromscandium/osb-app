const { withGradleProperties } = require('@expo/config-plugins');

const LIMITS = {
  'org.gradle.jvmargs': '-Xmx2048m -XX:MaxMetaspaceSize=512m',
  'org.gradle.workers.max': '4',
  'kotlin.daemon.jvmargs': '-Xmx1024m',
  'org.gradle.parallel': 'false',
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
