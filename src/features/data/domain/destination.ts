import type { File } from 'expo-file-system';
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

const writeInto = async (
  directoryUri: string,
  file: File,
  mimeType: string,
): Promise<ExportOutcome> => {
  const target = await StorageAccessFramework.createFileAsync(
    directoryUri,
    file.name,
    mimeType,
  );

  await StorageAccessFramework.writeAsStringAsync(target, await file.base64(), {
    encoding: 'base64',
  });

  return { kind: 'saved', where: folderName(directoryUri) };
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
      await forgetFolder();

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
