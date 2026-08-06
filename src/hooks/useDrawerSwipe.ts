import { useEffect } from 'react';

import { useNavigationStore } from '@/store/navigation';

export const EDGE_SWIPE_WIDTH = 80;

export const useReportTabIndex = (index: number): void => {
  const setAtFirstTab = useNavigationStore((store) => store.setAtFirstTab);

  useEffect(() => {
    setAtFirstTab(index === 0);
  }, [index, setAtFirstTab]);
};
