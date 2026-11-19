import { requireOptionalNativeModule } from 'expo';

type IconsNative = {
  wear: (alias: string) => string | null;
};

const native = requireOptionalNativeModule<IconsNative>('OsbIcons');

export const wearIcon = (alias: string): string | null =>
  native?.wear(alias) ?? null;

export const hasIconSwitch = native !== null;
