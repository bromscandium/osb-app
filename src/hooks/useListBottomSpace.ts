import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useBottomSpace } from '@/components/navigation/BottomSpace';
import { SEARCH_BAR_HEIGHT } from '@/config/layout';
import { SPACE } from '@/config/spacing';

export const useListBottomSpace = (): number => {
  const insets = useSafeAreaInsets();
  const chrome = useBottomSpace();

  return SEARCH_BAR_HEIGHT + (chrome ?? insets.bottom) + SPACE.screenY;
};
