import { Directory, File, Paths } from 'expo-file-system';

export const sqliteDirectory = (): Directory => {
  const directory = new Directory(Paths.document, 'SQLite');
  if (!directory.exists) directory.create({ intermediates: true });

  return directory;
};

export const DATABASE_DIRECTORY = sqliteDirectory().uri;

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

export const IMPORT_FILE = 'osb-import.db';

export const stageImport = async (source: File): Promise<void> => {
  await stageFile(source, IMPORT_FILE);
};

export const stagedImport = (): File =>
  new File(sqliteDirectory(), IMPORT_FILE);

export const discardStagedImport = (): void => {
  const target = stagedImport();
  if (target.exists) target.delete();
};
