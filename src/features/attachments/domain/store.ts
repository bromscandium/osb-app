import { Directory, File, Paths } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { eq } from 'drizzle-orm';

import { attachments, db } from '@/lib/db';
import { newId } from '@/lib/id';
import { ATTACHMENT_FOLDER, attachmentName } from './names';

export const attachmentDirectory = (): Directory => {
  const directory = new Directory(Paths.document, ATTACHMENT_FOLDER);
  if (!directory.exists) directory.create({ intermediates: true });

  return directory;
};

export const photoUri = (stored: string): string =>
  new File(attachmentDirectory(), stored.split('/').pop() ?? stored).uri;

export const attachmentsForQuery = (transactionId: string) =>
  db
    .select()
    .from(attachments)
    .where(eq(attachments.transactionId, transactionId));

export const pickPhoto = async (): Promise<string | null> => {
  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) return null;

  const picked = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    quality: 0.8,
  });

  return picked.canceled ? null : (picked.assets[0]?.uri ?? null);
};

export const attachPhoto = async (
  transactionId: string,
  uri: string,
): Promise<void> => {
  const id = newId();
  const target = new File(attachmentDirectory(), attachmentName(id, uri));

  await new File(uri).copy(target);

  await db.insert(attachments).values({
    id,
    transactionId,
    uri: target.name,
    kind: 'photo',
  });
};

export const detachPhoto = async (id: string, uri: string): Promise<void> => {
  const file = new File(uri);
  if (file.exists) file.delete();

  await db.delete(attachments).where(eq(attachments.id, id));
};

export const photoAsPicture = async (
  uri: string,
): Promise<{ base64: string; mime: string } | null> => {
  const file = new File(uri);
  if (!file.exists) return null;

  const base64 = await file.base64();

  return base64 ? { base64, mime: file.type ?? 'image/jpeg' } : null;
};

export const takePhoto = async (): Promise<string | null> => {
  const permission = await ImagePicker.requestCameraPermissionsAsync();
  if (!permission.granted) return null;

  const taken = await ImagePicker.launchCameraAsync({
    mediaTypes: ['images'],
    quality: 0.8,
  });

  return taken.canceled ? null : (taken.assets[0]?.uri ?? null);
};
