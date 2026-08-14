import { useEffect } from 'react';
import { useNavigation } from 'expo-router';

import { useNavigationStore } from '@/store/navigation';

export const EDGE_SWIPE_WIDTH = 80;

export const useReportTabIndex = (index: number): void => {
  const setAtFirstTab = useNavigationStore((store) => store.setAtFirstTab);

  useEffect(() => {
    setAtFirstTab(index === 0);
  }, [index, setAtFirstTab]);
};

export const useTabEdgeSwipe = (atFirst: boolean): void => {
  const navigation = useNavigation();

  useEffect(() => {
    navigation.setOptions({
      swipeEdgeWidth: atFirst ? EDGE_SWIPE_WIDTH : 0,
    });

    return () => navigation.setOptions({ swipeEdgeWidth: undefined });
  }, [navigation, atFirst]);
};

export const useEdgeSwipeOnly = (): void => {
  const navigation = useNavigation();

  useEffect(() => {
    navigation.setOptions({ swipeEdgeWidth: EDGE_SWIPE_WIDTH });

    return () => navigation.setOptions({ swipeEdgeWidth: undefined });
  }, [navigation]);
};
