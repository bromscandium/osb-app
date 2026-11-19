import { Directory, File, Paths } from 'expo-file-system';
import { zipSync } from 'fflate';

import { attachmentDirectory } from '@/features/attachments/domain/store';
import { isPhoto } from '@/features/attachments/domain/names';
import { PHONE_ICON_FOLDER, phoneIconFolder } from '@/lib/phone-icons';
import { usedPhoneIconFiles } from '@/lib/db/repositories/phone-icon-use';
import { snapshotLedger } from '@/lib/db';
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
import { mirrorIntoFolder } from './destination';
import { openedLedger, unpackPhotos } from './restore-file';

export const BACKUP_FOLDER = 'backups';

const KEEP = 20;

export interface BackupEntry {
  name: string;
  takenAt: string;
  size: number;
  files: number;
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
    files: files.length,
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
    .filter((entry) => entry.files > 0);

export const pruneBackups = (keep: number): void => {
  for (const entry of listBackups().slice(keep)) entry.folder.delete();
};

const photoArchive = async (): Promise<Uint8Array | null> => {
  const photos = filesIn(attachmentDirectory()).filter((file) =>
    isPhoto(file.name),
  );

  const used = await usedPhoneIconFiles();
  const icons = filesIn(phoneIconFolder()).filter((icon) =>
    used.has(icon.name),
  );

  if (photos.length === 0 && icons.length === 0) return null;

  const packed: Record<string, Uint8Array> = {};

  for (const photo of photos) {
    packed[photo.name] = await photo.bytes();
  }

  for (const icon of icons) {
    packed[`${PHONE_ICON_FOLDER}/${icon.name}`] = await icon.bytes();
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
      file.writeSync(bytes);
      return;
    }

    const sealed = sealWithPassword(bytes, password);
    const file = new File(folder, sealedName(name));

    file.create({ overwrite: true });
    file.writeSync(sealed);
  };

  try {
    const snapshot = new File(Paths.cache, `osb-snapshot-${Date.now()}.db`);
    if (snapshot.exists) snapshot.delete();

    try {
      await snapshotLedger(snapshot.uri);
      write(LEDGER_FILE, await snapshot.bytes());
    } finally {
      if (snapshot.exists) snapshot.delete();
    }

    const photos = await photoArchive();
    if (photos) write(PHOTOS_FILE, photos);
  } catch (failure) {
    folder.delete();
    throw failure;
  }

  pruneBackups(KEEP);

  await mirrorIntoFolder(filesIn(folder), folder.name).catch(() => undefined);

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

  const opened = openedLedger();
  if (opened.exists) opened.delete();
  opened.create();
  opened.writeSync(bytes);

  return opened;
};

export const restorePhotos = async (
  entry: BackupEntry,
  password: string | null,
): Promise<void> => {
  const sealed = new File(entry.folder, sealedName(PHOTOS_FILE));
  const plain = new File(entry.folder, PHOTOS_FILE);

  const archive = entry.sealed
    ? password === null || !sealed.exists
      ? null
      : openWithPassword(await sealed.text(), password)
    : plain.exists
      ? await plain.bytes()
      : null;

  if (!archive) return;

  await unpackPhotos(archive);
};
