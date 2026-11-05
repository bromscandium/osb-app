import { wearIcon } from '@modules/osb-icons';
import { aliasFor } from './app-icons';

export const applyAppIcon = (name: string): boolean =>
  wearIcon(aliasFor(name)) !== null;
