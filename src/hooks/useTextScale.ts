import { useAppearanceStore } from '@/store/appearance';

export interface TextScale {
  scale: number;
  fromSystem: boolean;
}

export const useTextScale = (): TextScale => {
  const fontScale = useAppearanceStore((state) => state.fontScale);
  const fromSystem = useAppearanceStore((state) => state.useSystemFontScale);

  return { scale: fromSystem ? 1 : fontScale, fromSystem };
};
