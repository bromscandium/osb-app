const { withAppBuildGradle } = require('@expo/config-plugins');

const MARK = '// osb: name the apk after the app, its version and its codename';

const block = (codename) => `
${MARK}
android.applicationVariants.all { variant ->
    variant.outputs.all { output ->
        def name = android.defaultConfig.versionName
        def kind = variant.buildType.name
        def built = project.hasProperty("reactNativeArchitectures")
            ? project.property("reactNativeArchitectures").split(",").findAll { it }
            : []
        def tag = built.size() == 1 ? (built[0] == "arm64-v8a" ? "arm64" : built[0]) : ""
        def lone = tag ? "-\${tag}" : ""
        def suffix = kind == "release" ? "" : "-\${kind}"
        outputFileName = "osb-app-\${name}-${codename}\${lone}\${suffix}.apk"
    }
}
`;

const withApkName = (config) =>
  withAppBuildGradle(config, (gradle) => {
    const codename = gradle.extra?.codename;

    if (typeof codename !== 'string' || codename.length === 0) return gradle;
    if (gradle.modResults.contents.includes(MARK)) return gradle;

    gradle.modResults.contents = `${gradle.modResults.contents.trimEnd()}\n${block(
      codename,
    )}`;

    return gradle;
  });

module.exports = withApkName;
