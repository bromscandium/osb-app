const fs = require('fs');
const path = require('path');
const { withDangerousMod } = require('expo/config-plugins');

const RULES = [
  '-keep class * extends androidx.room.RoomDatabase { <init>(); }',
  '-keep class androidx.work.impl.WorkDatabase_Impl { *; }',
];

const MARK = '# osb keep rules';

const withKeepRules = (config) =>
  withDangerousMod(config, [
    'android',
    (inner) => {
      const file = path.join(
        inner.modRequest.platformProjectRoot,
        'app',
        'proguard-rules.pro',
      );
      const held = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';

      if (!held.includes(MARK)) {
        fs.writeFileSync(file, `${held}\n${MARK}\n${RULES.join('\n')}\n`);
      }

      return inner;
    },
  ]);

module.exports = withKeepRules;
