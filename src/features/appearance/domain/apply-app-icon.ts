import { appIconFor } from './app-icons';

interface AlternateIcons {
  supportsAlternateIcons: boolean;
  setAlternateAppIcon: (name: string | null) => Promise<string>;
}

export const applyAppIcon = async (name: string): Promise<boolean> => {
  let icons: AlternateIcons;

  try {
    icons = (await import('expo-alternate-app-icons')) as AlternateIcons;
  } catch {
    return false;
  }

  if (!icons.supportsAlternateIcons) return false;

  try {
    await icons.setAlternateAppIcon(appIconFor(name).alternate);
    return true;
  } catch {
    return false;
  }
};
