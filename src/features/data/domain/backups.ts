import { Directory, File, Paths } from 'expo-file-system';

import { DATABASE_NAME } from '@/lib/db';
import { nowIso } from '@/lib/time';
import {
  backupFileName,
  backupTakenAt,
  isBackupName,
  newestFirst,
} from './backup-name';
import { sqliteDirectory } from './staging';

export const BACKUP_FOLDER = 'backups';

/** Enough history to undo a bad week, without the folder growing forever. */
const KEEP = 20;

export interface BackupEntry {
  name: string;
  takenAt: string;
  size: number;
  file: File;
}

/**
 * One folder inside the app's own storage holds every backup, so restoring is
 * a matter of picking from a list rather than hunting for a file. It survives
 * updates and is gone on uninstall, which is exactly why exporting a copy
 * elsewhere stays a separate thing.
 */
export const backupDirectory = (): Directory => {
  const directory = new Directory(Paths.document, BACKUP_FOLDER);
  if (!directory.exists) directory.create({ intermediates: true });

  return directory;
};

export const listBackups = (): BackupEntry[] =>
  backupDirectory()
    .list()
    .filter((entry): entry is File => entry instanceof File)
    .filter((entry) => isBackupName(entry.name))
    .sort((a, b) => newestFirst(a.name, b.name))
    .map((file) => ({
      name: file.name,
      takenAt: backupTakenAt(file.name) ?? nowIso(),
      size: file.size ?? 0,
      file,
    }));

export const pruneBackups = (keep: number): void => {
  for (const entry of listBackups().slice(keep)) entry.file.delete();
};

export const createBackup = async (): Promise<BackupEntry> => {
  const source = new File(sqliteDirectory(), DATABASE_NAME);
  const target = new File(backupDirectory(), backupFileName(nowIso()));

  if (target.exists) target.delete();
  await source.copy(target);
  pruneBackups(KEEP);

  return {
    name: target.name,
    takenAt: backupTakenAt(target.name) ?? nowIso(),
    size: target.size ?? 0,
    file: target,
  };
};

export const deleteBackup = (name: string): void => {
  const file = new File(backupDirectory(), name);
  if (file.exists) file.delete();
};
