import { hasIconSwitch, wearIcon } from '@modules/osb-icons';

import { aliasFor, appIconFor } from './app-icons';

const applyOnApple = (name: string): Promise<boolean> =>
  import('expo-alternate-app-icons')
    .then((icons) => icons.setAlternateAppIcon(appIconFor(name).alternate))
    .then(() => true)
    .catch(() => false);

export const applyAppIcon = (name: string): Promise<boolean> =>
  hasIconSwitch
    ? Promise.resolve(wearIcon(aliasFor(name)) !== null)
    : applyOnApple(name);
