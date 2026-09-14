import { wearIcon } from '@modules/osb-icons';
import { appIconFor } from './app-icons';

const ACTIVITY = 'MainActivity';

export const aliasFor = (name: string): string =>
  `${ACTIVITY}${appIconFor(name).alternate ?? ''}`;

export const applyAppIcon = (name: string): boolean =>
  wearIcon(aliasFor(name)) !== null;
