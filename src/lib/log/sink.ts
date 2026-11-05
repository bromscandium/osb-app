import { Directory, File, Paths } from 'expo-file-system';

import { byteLength, drainLog, setLogMirror, shouldRotate } from '.';

const FOLDER = 'logs';
const CURRENT = 'osb.log';
const PREVIOUS = 'osb.1.log';
const FLUSH_EVERY_MS = 30_000;

const logDirectory = (): Directory => {
  const directory = new Directory(Paths.document, FOLDER);
  if (!directory.exists) directory.create({ intermediates: true });

  return directory;
};

const rotate = (current: File): void => {
  const previous = new File(logDirectory(), PREVIOUS);
  if (previous.exists) previous.delete();
  current.moveSync(previous);
};

export const flushLog = (): void => {
  const lines = drainLog();
  if (lines.length === 0) return;

  const text = `${lines.join('\n')}\n`;

  try {
    const current = new File(logDirectory(), CURRENT);

    if (current.exists && shouldRotate(current.size ?? 0, byteLength(text))) {
      rotate(current);
    }

    const target = new File(logDirectory(), CURRENT);
    if (!target.exists) target.create();
    target.writeSync(text, { append: true });
  } catch {
    return;
  }
};

export const readLogText = (): string => {
  flushLog();

  return [PREVIOUS, CURRENT]
    .map((name) => new File(logDirectory(), name))
    .filter((file) => file.exists)
    .map((file) => file.textSync())
    .join('');
};

let started = false;

export const startLogSink = (): void => {
  if (started) return;
  started = true;

  if (__DEV__) {
    setLogMirror((level, line) => {
      if (level === 'error') console.error(line);
      else if (level === 'warn') console.warn(line);
      else console.log(line);
    });
  }

  setInterval(flushLog, FLUSH_EVERY_MS);
};
