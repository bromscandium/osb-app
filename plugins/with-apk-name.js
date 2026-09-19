const { withAppBuildGradle } = require('@expo/config-plugins');

const MARK = '// osb: name the apk after the app and its version';

const BLOCK = `
${MARK}
android.applicationVariants.all { variant ->
    variant.outputs.all { output ->
        def name = android.defaultConfig.versionName
        outputFileName = "osb-app-\${name}-\${variant.buildType.name}.apk"
    }
}
`;

const withApkName = (config) =>
  withAppBuildGradle(config, (gradle) => {
    if (gradle.modResults.contents.includes(MARK)) return gradle;

    gradle.modResults.contents = `${gradle.modResults.contents.trimEnd()}\n${BLOCK}`;

    return gradle;
  });

module.exports = withApkName;
