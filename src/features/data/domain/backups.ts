import { Directory, File, Paths } from 'expo-file-system';
import { zipSync } from 'fflate';

import { attachmentDirectory } from '@/features/attachments/domain/store';
import { isPhoto } from '@/features/attachments/domain/names';
import { DATABASE_NAME } from '@/lib/db';
import { fromBase64 } from '@/lib/secrets/cipher';
import { nowIso } from '@/lib/time';
import {
  backupFolderName,
  backupTakenAt,
  isBackupName,
  newestFirst,
  LEDGER_FILE,
  PHOTOS_FILE,
} from './backup-name';
import {
  openWithPassword,
  sealedName,
  sealWithPassword,
} from './backup-crypto';
import { sqliteDirectory } from './staging';

export const BACKUP_FOLDER = 'backups';

const KEEP = 20;

export interface BackupEntry {
  name: string;
  takenAt: string;
  size: number;
  sealed: boolean;
  folder: Directory;
}

export const backupDirectory = (): Directory => {
  const directory = new Directory(Paths.document, BACKUP_FOLDER);
  if (!directory.exists) directory.create({ intermediates: true });

  return directory;
};

const filesIn = (folder: Directory): File[] =>
  folder.list().filter((entry): entry is File => entry instanceof File);

const entryFor = (folder: Directory): BackupEntry => {
  const files = filesIn(folder);

  return {
    name: folder.name,
    takenAt: backupTakenAt(folder.name) ?? nowIso(),
    size: files.reduce((total, file) => total + (file.size ?? 0), 0),
    sealed: files.some((file) => file.name.endsWith('.enc')),
    folder,
  };
};

export const listBackups = (): BackupEntry[] =>
  backupDirectory()
    .list()
    .filter((entry): entry is Directory => entry instanceof Directory)
    .filter((entry) => isBackupName(entry.name))
    .sort((a, b) => newestFirst(a.name, b.name))
    .map(entryFor)
    .filter((entry) => entry.size > 0);

export const pruneBackups = (keep: number): void => {
  for (const entry of listBackups().slice(keep)) entry.folder.delete();
};

const photoArchive = async (): Promise<Uint8Array | null> => {
  const photos = filesIn(attachmentDirectory()).filter((file) =>
    isPhoto(file.name),
  );

  if (photos.length === 0) return null;

  const packed: Record<string, Uint8Array> = {};

  for (const photo of photos) {
    packed[photo.name] = fromBase64(await photo.base64());
  }

  return zipSync(packed, { level: 6 });
};

export const createBackup = async (
  password: string | null = null,
): Promise<BackupEntry> => {
  const folder = new Directory(backupDirectory(), backupFolderName(nowIso()));
  if (folder.exists) folder.delete();
  folder.create({ intermediates: true });

  const write = (name: string, bytes: Uint8Array) => {
    if (password === null) {
      const file = new File(folder, name);
      file.create({ overwrite: true });
      file.write(bytes);
      return;
    }

    const sealed = sealWithPassword(bytes, password);
    const file = new File(folder, sealedName(name));

    file.create({ overwrite: true });
    file.write(sealed);
  };

  try {
    const ledger = new File(sqliteDirectory(), DATABASE_NAME);
    write(LEDGER_FILE, fromBase64(await ledger.base64()));

    const photos = await photoArchive();
    if (photos) write(PHOTOS_FILE, photos);
  } catch (failure) {
    folder.delete();
    throw failure;
  }

  pruneBackups(KEEP);

  return entryFor(folder);
};

export const deleteBackup = (name: string): void => {
  const folder = new Directory(backupDirectory(), name);
  if (folder.exists) folder.delete();
};

export const ledgerOf = async (
  entry: BackupEntry,
  password: string | null,
): Promise<File | null> => {
  const sealed = new File(entry.folder, sealedName(LEDGER_FILE));

  if (!entry.sealed) {
    const plain = new File(entry.folder, LEDGER_FILE);
    return plain.exists ? plain : null;
  }

  if (password === null || !sealed.exists) return null;

  const bytes = openWithPassword(await sealed.text(), password);
  if (!bytes) return null;

  const opened = new File(Paths.cache, LEDGER_FILE);
  if (opened.exists) opened.delete();
  opened.create();
  opened.write(bytes);

  return opened;
};

export const restorePhotos = async (
  entry: BackupEntry,
  password: string | null,
): Promise<void> => {
  const { unzipSync } = await import('fflate');

  const sealed = new File(entry.folder, sealedName(PHOTOS_FILE));
  const plain = new File(entry.folder, PHOTOS_FILE);

  const archive = entry.sealed
    ? password === null || !sealed.exists
      ? null
      : openWithPassword(await sealed.text(), password)
    : plain.exists
      ? fromBase64(await plain.base64())
      : null;

  if (!archive) return;

  const target = attachmentDirectory();

  for (const [name, bytes] of Object.entries(unzipSync(archive))) {
    const file = new File(target, name);
    if (file.exists) file.delete();

    file.create();
    file.write(bytes);
  }
};

export const backupBundle = async (
  entry: BackupEntry,
): Promise<File | null> => {
  const files = filesIn(entry.folder);
  if (files.length === 0) return null;

  const packed: Record<string, Uint8Array> = {};

  for (const file of files) {
    packed[file.name] = fromBase64(await file.base64());
  }

  const bundle = new File(Paths.cache, `${entry.name}.zip`);
  if (bundle.exists) bundle.delete();

  bundle.create();
  bundle.write(zipSync(packed, { level: 6 }));

  return bundle;
};
