import { File, Paths } from 'expo-file-system';

import { attachmentDirectory } from '@/features/attachments/domain/store';
import { isPhoto } from '@/features/attachments/domain/names';
import { PHONE_ICON_FOLDER, phoneIconFolder } from '@/lib/phone-icons';
import { isSealedName, openWithPassword } from './backup-crypto';
import { LEDGER_FILE } from './backup-name';
import { isZip } from './zip-magic';

export const needsPassword = (picked: File): boolean =>
  isSealedName(picked.name);

export const unpackPhotos = async (archive: Uint8Array): Promise<number> => {
  const { unzipSync } = await import('fflate');
  const target = attachmentDirectory();
  let unpacked = 0;

  for (const [path, bytes] of Object.entries(unzipSync(archive))) {
    const name = path.split('/').pop() ?? '';
    const icon = path.startsWith(`${PHONE_ICON_FOLDER}/`);
    if (!icon && !isPhoto(name)) continue;

    const file = new File(icon ? phoneIconFolder() : target, name);
    if (file.exists) file.delete();

    file.create();
    file.writeSync(bytes);
    if (!icon) unpacked += 1;
  }

  return unpacked;
};

export type Opened =
  | { kind: 'photos'; archive: Uint8Array }
  | { kind: 'ledger'; file: File }
  | { kind: 'wrongPassword' };

export const openedLedger = (): File =>
  new File(Paths.cache, `osb-opened-${LEDGER_FILE}`);

export const forgetOpenedLedger = (): void => {
  for (const left of [openedLedger(), new File(Paths.cache, LEDGER_FILE)]) {
    if (left.exists) left.delete();
  }
};

const asLedger = (bytes: Uint8Array): File => {
  const opened = openedLedger();
  if (opened.exists) opened.delete();

  opened.create();
  opened.writeSync(bytes);

  return opened;
};

export const openPicked = async (
  picked: File,
  password: string | null,
): Promise<Opened> => {
  if (!needsPassword(picked)) {
    const bytes = await picked.bytes();

    return isZip(bytes)
      ? { kind: 'photos', archive: bytes }
      : { kind: 'ledger', file: picked };
  }

  const bytes =
    password === null ? null : openWithPassword(await picked.text(), password);
  if (!bytes) return { kind: 'wrongPassword' };

  return isZip(bytes)
    ? { kind: 'photos', archive: bytes }
    : { kind: 'ledger', file: asLedger(bytes) };
};
