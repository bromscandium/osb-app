export const BACKUP_EXTENSION = '.osb';

const PREFIX = 'osb-';
const STAMP = /^osb-(\d{4})-(\d{2})-(\d{2})-(\d{2})-(\d{2})-(\d{2})\.osb$/;

/**
 * A backup is named for the moment it was taken, because the name is the only
 * thing that survives being copied off the device. Reading the date back out
 * of it is what lets a folder of them be listed newest first without asking
 * the filesystem anything.
 */
export const backupFileName = (takenAt: string): string =>
  `${PREFIX}${takenAt.slice(0, 19).replace(/[:T]/g, '-')}${BACKUP_EXTENSION}`;

export const backupTakenAt = (name: string): string | null => {
  const parts = STAMP.exec(name);
  if (!parts) return null;

  const [, year, month, day, hour, minute, second] = parts;
  const iso = `${year}-${month}-${day}T${hour}:${minute}:${second}.000Z`;

  return Number.isNaN(Date.parse(iso)) ? null : iso;
};

export const isBackupName = (name: string): boolean =>
  backupTakenAt(name) !== null;

export const newestFirst = (a: string, b: string): number => b.localeCompare(a);
