import { File as SystemFile, type File } from 'expo-file-system';
import { StorageAccessFramework } from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';

import { readSetting, writeSetting } from '@/lib/db/repositories/settings';
import { folderName } from './folder-name';

export const exportDestinations = ['folder', 'share'] as const;
export type ExportDestination = (typeof exportDestinations)[number];

export type ExportOutcome =
  | { kind: 'saved'; where: string }
  | { kind: 'shared' }
  | { kind: 'cancelled' }
  | { kind: 'refused'; why: string };

const FOLDER = 'data.exportFolder';

export const chosenFolder = (): Promise<string | null> => readSetting(FOLDER);

export const forgetFolder = (): Promise<void> => writeSetting(FOLDER, '');

export const chooseFolder = async (): Promise<string | null> => {
  const permission =
    await StorageAccessFramework.requestDirectoryPermissionsAsync();

  if (!permission.granted) return null;

  await writeSetting(FOLDER, permission.directoryUri);

  return permission.directoryUri;
};

const placeInto = async (
  directoryUri: string,
  file: File,
  mimeType: string,
  name: string = file.name,
): Promise<void> => {
  const target = await StorageAccessFramework.createFileAsync(
    directoryUri,
    name,
    mimeType,
  );

  new SystemFile(target).writeSync(await file.bytes());
};

const writeInto = async (
  directoryUri: string,
  file: File,
  mimeType: string,
): Promise<ExportOutcome> => {
  await placeInto(directoryUri, file, mimeType);

  return { kind: 'saved', where: folderName(directoryUri) };
};

export const mirrorIntoFolder = async (
  files: readonly File[],
  prefix: string,
): Promise<void> => {
  const remembered = await chosenFolder();
  if (!remembered) return;

  for (const file of files) {
    await placeInto(
      remembered,
      file,
      'application/octet-stream',
      `${prefix}-${file.name}`,
    );
  }
};

const reasonOf = (failure: unknown): string =>
  failure instanceof Error ? failure.message : String(failure);

const saveToFolder = async (
  file: File,
  mimeType: string,
): Promise<ExportOutcome> => {
  const remembered = await chosenFolder();

  if (remembered) {
    try {
      return await writeInto(remembered, file, mimeType);
    } catch (failure) {
      return { kind: 'refused', why: reasonOf(failure) };
    }
  }

  const chosen = await chooseFolder();
  if (!chosen) return { kind: 'cancelled' };

  try {
    return await writeInto(chosen, file, mimeType);
  } catch (failure) {
    return { kind: 'refused', why: reasonOf(failure) };
  }
};

const shareFile = async (
  file: File,
  mimeType: string,
): Promise<ExportOutcome> => {
  if (!(await Sharing.isAvailableAsync())) return { kind: 'cancelled' };

  await Sharing.shareAsync(file.uri, { mimeType });

  return { kind: 'shared' };
};

export const deliver = (
  file: File,
  mimeType: string,
  destination: ExportDestination,
): Promise<ExportOutcome> =>
  destination === 'folder'
    ? saveToFolder(file, mimeType)
    : shareFile(file, mimeType);
