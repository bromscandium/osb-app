import { Directory, File, Paths } from 'expo-file-system';
import { copyAsync } from 'expo-file-system/legacy';

export const sqliteDirectory = (): Directory => {
  const directory = new Directory(Paths.join(Paths.document, 'SQLite'));
  if (!directory.exists) directory.create({ intermediates: true });

  return directory;
};

export const stageFile = async (uri: string, name: string): Promise<File> => {
  const directory = sqliteDirectory();
  const target = new File(directory, name);
  if (target.exists) target.delete();

  await copyAsync({ from: uri, to: target.uri });

  return target;
};
