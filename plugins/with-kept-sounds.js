const fs = require('fs');
const path = require('path');
const { withDangerousMod } = require('expo/config-plugins');

const keepFile = (names) => `<?xml version="1.0" encoding="utf-8"?>
<resources xmlns:tools="http://schemas.android.com/tools"
    tools:keep="${names.map((name) => `@raw/${name}`).join(',')}" />
`;

const soundNames = (projectRoot) => {
  const folder = path.join(projectRoot, 'sounds');

  return fs.existsSync(folder)
    ? fs
        .readdirSync(folder)
        .filter((file) => file.endsWith('.wav'))
        .map((file) => path.basename(file, '.wav'))
    : [];
};

const withKeptSounds = (config) =>
  withDangerousMod(config, [
    'android',
    (inner) => {
      const names = soundNames(inner.modRequest.projectRoot);
      if (names.length === 0) return inner;

      const raw = path.join(
        inner.modRequest.platformProjectRoot,
        'app',
        'src',
        'main',
        'res',
        'raw',
      );
      fs.mkdirSync(raw, { recursive: true });
      fs.writeFileSync(path.join(raw, 'keep_sounds.xml'), keepFile(names));

      return inner;
    },
  ]);

module.exports = withKeptSounds;
