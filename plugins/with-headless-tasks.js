const { withDangerousMod } = require('@expo/config-plugins');
const fs = require('node:fs');
const path = require('node:path');

const MARKER = 'expo.modules.taskManager';

const RULES = [
  '',
  '# Background tasks are reached by name from native code, so R8 cannot see the use.',
  '-keep class expo.modules.adapters.react.apploader.** { *; }',
  '-keep class expo.modules.taskManager.** { *; }',
  '-keep class expo.modules.backgroundtask.** { *; }',
  '-keep class expo.modules.notifications.** { *; }',
  '',
  '# Nothing here is read by a person, so nothing here needs to be readable.',
  '-allowaccessmodification',
  '-optimizationpasses 3',
  '-renamesourcefileattribute SourceFile',
  '',
].join('\n');

const withHeadlessTasks = (config) =>
  withDangerousMod(config, [
    'android',
    (modConfig) => {
      const file = path.join(
        modConfig.modRequest.platformProjectRoot,
        'app',
        'proguard-rules.pro',
      );

      const existing = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';

      if (!existing.includes(MARKER)) {
        fs.writeFileSync(file, `${existing}${RULES}`);
      }

      return modConfig;
    },
  ]);

module.exports = withHeadlessTasks;
