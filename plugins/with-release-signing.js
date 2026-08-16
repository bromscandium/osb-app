const { withAppBuildGradle } = require('@expo/config-plugins');

const RELEASE_CONFIG = `        release {
            if (project.hasProperty('OSB_KEYSTORE_FILE')) {
                storeFile file(OSB_KEYSTORE_FILE)
                storePassword OSB_KEYSTORE_PASSWORD
                keyAlias OSB_KEY_ALIAS
                keyPassword OSB_KEY_PASSWORD
            }
        }
`;

const DEBUG_BLOCK = `        debug {
            storeFile file('debug.keystore')
            storePassword 'android'
            keyAlias 'androiddebugkey'
            keyPassword 'android'
        }
`;

const RELEASE_SIGNING =
  "            signingConfig project.hasProperty('OSB_KEYSTORE_FILE') ? signingConfigs.release : signingConfigs.debug";

const DEBUG_BUILD_TYPE = `        debug {
            signingConfig signingConfigs.debug
        }`;

const DEBUG_BUILD_TYPE_SIGNED = `        debug {
${RELEASE_SIGNING}
        }`;

const withReleaseSigning = (config) =>
  withAppBuildGradle(config, (gradle) => {
    let contents = gradle.modResults.contents;

    if (!contents.includes('OSB_KEYSTORE_FILE')) {
      contents = contents.replace(DEBUG_BLOCK, DEBUG_BLOCK + RELEASE_CONFIG);
      contents = contents.replace(
        /            \/\/ Caution! In production[\s\S]*?\n            signingConfig signingConfigs\.debug/,
        RELEASE_SIGNING,
      );
      contents = contents.replace(DEBUG_BUILD_TYPE, DEBUG_BUILD_TYPE_SIGNED);
    }

    gradle.modResults.contents = contents;

    return gradle;
  });

module.exports = withReleaseSigning;
