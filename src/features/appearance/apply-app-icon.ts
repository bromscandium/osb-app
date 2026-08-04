import {
  setAlternateAppIcon,
  supportsAlternateIcons,
} from 'expo-alternate-app-icons';

import { appIconFor } from './app-icons';

export const applyAppIcon = async (name: string): Promise<boolean> => {
  if (!supportsAlternateIcons) return false;

  try {
    await setAlternateAppIcon(appIconFor(name).alternate);
    return true;
  } catch {
    return false;
  }
};
