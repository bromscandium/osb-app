import type { File } from 'expo-file-system';
import { StorageAccessFramework } from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';

import { folderName } from './folder-name';

export const exportDestinations = ['folder', 'share'] as const;
export type ExportDestination = (typeof exportDestinations)[number];

export type ExportOutcome =
  { kind: 'saved'; where: string } | { kind: 'shared' } | { kind: 'cancelled' };

const saveToFolder = async (
  file: File,
  mimeType: string,
): Promise<ExportOutcome> => {
  const permission =
    await StorageAccessFramework.requestDirectoryPermissionsAsync();

  if (!permission.granted) return { kind: 'cancelled' };

  const target = await StorageAccessFramework.createFileAsync(
    permission.directoryUri,
    file.name,
    mimeType,
  );

  await StorageAccessFramework.writeAsStringAsync(target, await file.base64(), {
    encoding: 'base64',
  });

  return { kind: 'saved', where: folderName(permission.directoryUri) };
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
