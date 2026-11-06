import { useEffect } from 'react';

import { applyVisionMatrix } from '@modules/osb-vision';
import { visionMatrix } from '@/lib/theme/vision-matrix';
import { useAppearanceStore } from '@/store/appearance';

export const useVisionFilter = (): void => {
  const colorVision = useAppearanceStore((state) => state.colorVision);

  useEffect(() => {
    applyVisionMatrix(visionMatrix(colorVision));
  }, [colorVision]);
};
