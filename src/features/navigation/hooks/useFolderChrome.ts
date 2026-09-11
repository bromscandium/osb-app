import type { ReactNode } from 'react';
import { useEffect } from 'react';
import { useIsFocused } from 'expo-router';

import { useChromeStore } from '@/store/chrome';

export const useFolderChrome = (
  action: ReactNode,
  below: ReactNode = null,
  above: ReactNode = null,
): void => {
  const focused = useIsFocused();

  useEffect(() => {
    if (!focused) return;

    useChromeStore.getState().set({ action, above, below });
  }, [focused, action, above, below]);
};
