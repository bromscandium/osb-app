import { Directory, File, Paths } from 'expo-file-system';
import { defaultDatabaseDirectory } from 'expo-sqlite';

export const sqliteDirectory = (): Directory => {
  const configured: unknown = defaultDatabaseDirectory;

  const directory =
    typeof configured === 'string' && configured.length > 0
      ? new Directory(
          configured.includes('://') ? configured : `file://${configured}`,
        )
      : new Directory(Paths.document, 'SQLite');

  console.log('[staging] dir', String(configured), directory.uri);
  if (!directory.exists) directory.create({ intermediates: true });

  return directory;
};

export const pickDatabase = async (): Promise<File | null> => {
  const picked = await File.pickFileAsync({ mimeTypes: '*/*' });

  return picked.canceled ? null : picked.result;
};

export const stageFile = async (source: File, name: string): Promise<File> => {
  const directory = sqliteDirectory();
  const target = new File(directory, name);
  if (target.exists) target.delete();

  await source.copy(target);

  return target;
};
