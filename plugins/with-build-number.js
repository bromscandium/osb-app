const { withAppBuildGradle } = require('expo/config-plugins');

const MARK = '// osb: a fourth version number that grows with every build';

const block = (base, tail) => `
${MARK}
def osbBuildFile = rootProject.file("../.build-number")
def osbBuilding = gradle.startParameter.taskNames.any { it.toLowerCase().contains("assemble") || it.toLowerCase().contains("bundle") }
def osbBuild = osbBuildFile.exists() ? osbBuildFile.text.trim().toInteger() : 0
if (osbBuilding) {
    osbBuildFile.text = String.valueOf(osbBuild + 1)
}
android.defaultConfig.versionName = "${base}.\${osbBuild}${tail}"
`;

const withBuildNumber = (config) =>
  withAppBuildGradle(config, (gradle) => {
    const match = /^(\d+\.\d+\.\d+)(.*)$/.exec(config.version ?? '');

    if (!match) return gradle;
    if (gradle.modResults.contents.includes(MARK)) return gradle;

    const [, base, tail] = match;
    const marker = '\nandroid.applicationVariants.all';
    const contents = gradle.modResults.contents;
    const at = contents.indexOf(marker);
    const insert = block(base, tail ?? '');

    gradle.modResults.contents =
      at === -1
        ? `${contents.trimEnd()}\n${insert}`
        : `${contents.slice(0, at)}\n${insert}${contents.slice(at)}`;

    return gradle;
  });

module.exports = withBuildNumber;
