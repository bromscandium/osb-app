import { appIcon, launchableApps, type PhoneApp } from '@modules/osb-notices';
import { Directory, File, Paths } from 'expo-file-system';

import { PHONE_ICON_PREFIX } from '@/lib/db/repositories/phone-icon-use';
import { readSetting, writeSetting } from '@/lib/db/repositories/settings';

const FOLDER = 'phone-icons';
const LIST = 'phoneIcons.list';
const PREFIX = PHONE_ICON_PREFIX;

export const isPhoneIcon = (value: string | null | undefined): boolean =>
  typeof value === 'string' && value.startsWith(PREFIX);

export const phoneIconValue = (packageName: string): string =>
  `${PREFIX}${packageName}`;

export const PHONE_ICON_FOLDER = FOLDER;

export const phoneIconFolder = (): Directory => folder();

const folder = (): Directory => {
  const directory = new Directory(Paths.document, FOLDER);
  if (!directory.exists) directory.create({ intermediates: true });

  return directory;
};

const fileFor = (packageName: string): File =>
  new File(folder(), `${packageName}.png`);

export const phoneIconReady = (value: string | null | undefined): boolean =>
  isPhoneIcon(value) && fileFor((value ?? '').slice(PREFIX.length)).exists;

export const phoneIconUri = (value: string): string =>
  fileFor(value.slice(PREFIX.length)).uri;

const bytesOf = (base64: string): Uint8Array =>
  Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));

const keep = async (app: PhoneApp, redraw: boolean): Promise<boolean> => {
  const file = fileFor(app.packageName);
  if (file.exists && !redraw) return true;

  const picture = await appIcon(app.packageName);
  if (!picture) return false;

  if (file.exists) file.delete();
  file.create();
  await file.write(bytesOf(picture));

  return true;
};

export const storedPhoneIcons = async (): Promise<PhoneApp[]> => {
  const stored = await readSetting(LIST);
  if (!stored) return [];

  try {
    const read: unknown = JSON.parse(stored);

    return Array.isArray(read) ? (read as PhoneApp[]) : [];
  } catch {
    return [];
  }
};

export const scanPhoneIcons = async (redraw = false): Promise<PhoneApp[]> => {
  const apps = await launchableApps();
  const kept: PhoneApp[] = [];

  for (const app of apps) {
    if (await keep(app, redraw).catch(() => false)) kept.push(app);
  }

  await writeSetting(LIST, JSON.stringify(kept));

  return kept;
};
