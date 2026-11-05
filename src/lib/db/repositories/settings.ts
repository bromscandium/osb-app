import { eq } from 'drizzle-orm';

import { db } from '../client';
import { settings } from '../schema';
import { mirrorSetting, replaceMirror } from '../settings-mirror';

export const readSetting = async (key: string): Promise<string | null> => {
  const rows = await db
    .select()
    .from(settings)
    .where(eq(settings.key, key))
    .limit(1);

  return rows[0]?.value ?? null;
};

export const writeSetting = async (
  key: string,
  value: string,
): Promise<void> => {
  await db
    .insert(settings)
    .values({ key, value })
    .onConflictDoUpdate({ target: settings.key, set: { value } });

  mirrorSetting(key, value);
};

export const refreshSettingsMirror = async (): Promise<void> => {
  replaceMirror(await db.select().from(settings));
};
