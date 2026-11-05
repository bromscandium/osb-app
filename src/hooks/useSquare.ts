import { PixelRatio } from 'react-native';

import { useAppearanceStore } from '@/store/appearance';

export const useUiScale = (): number => {
  const fontScale = useAppearanceStore((state) => state.fontScale);
  const fromSystem = useAppearanceStore((state) => state.useSystemFontScale);

  return Math.max(1, fromSystem ? PixelRatio.getFontScale() : fontScale);
};

export const useSquare = () => {
  const scale = useUiScale();

  return (side: number) => {
    const size = Math.round(side * scale);

    return { width: size, height: size };
  };
};
