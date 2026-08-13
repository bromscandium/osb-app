import { readSetting, writeSetting } from '@/lib/db/repositories/settings';

const KEY = 'backup.sealByDefault';

export const sealsBackups = async (): Promise<boolean> =>
  (await readSetting(KEY)) === 'true';

export const setSealsBackups = (value: boolean): Promise<void> =>
  writeSetting(KEY, String(value));
