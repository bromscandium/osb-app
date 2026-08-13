import { Platform } from 'react-native';

import {
  greyscaleStyle,
  ANDROID_RENDER_EFFECT,
  type GreyscaleStyle,
} from '@/lib/theme/greyscale';
import { useAppearanceStore } from '@/store/appearance';

const supported =
  Platform.OS !== 'android' ||
  Number(Platform.Version) >= ANDROID_RENDER_EFFECT;

export const useGreyscale = (): GreyscaleStyle | null => {
  const mode = useAppearanceStore((state) => state.surfaceMode);

  return greyscaleStyle(mode, supported);
};
