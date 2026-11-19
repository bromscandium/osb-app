import { useAppearanceStore } from '@/store/appearance';

import type { Proposal } from './proposal-kit';
import { lookWanted } from './propose-look';

export const applyLook = async ({ call }: Proposal): Promise<boolean> => {
  const wanted = lookWanted(call);
  const store = useAppearanceStore.getState();

  if (wanted.theme) await store.setThemeMode(wanted.theme);
  if (wanted.accent) await store.setAccent(wanted.accent);
  if (wanted.saturation) await store.setSaturation(wanted.saturation);
  if (wanted.surface) await store.setSurfaceMode(wanted.surface);

  return true;
};
