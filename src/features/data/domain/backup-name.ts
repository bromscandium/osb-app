export const BACKUP_EXTENSION = '.osb';

const PREFIX = 'osb-';
const STAMP = /^osb-(\d{4})-(\d{2})-(\d{2})-(\d{2})-(\d{2})-(\d{2})(?:\.osb)?$/;

export const backupFileName = (takenAt: string): string =>
  `${PREFIX}${takenAt.slice(0, 19).replace(/[:T]/g, '-')}${BACKUP_EXTENSION}`;

export const backupFolderName = (takenAt: string): string =>
  `${PREFIX}${takenAt.slice(0, 19).replace(/[:T]/g, '-')}`;

export const LEDGER_FILE = 'ledger.osb';
export const PHOTOS_FILE = 'photos.zip';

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
