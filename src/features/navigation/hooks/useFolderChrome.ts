import type { ReactNode } from 'react';
import { useEffect } from 'react';
import { useRoute } from 'expo-router';

import { useChromeStore } from '@/store/chrome';

export const useFolderChrome = (
  action: ReactNode,
  below: ReactNode = null,
  above: ReactNode = null,
): void => {
  const { name } = useRoute();

  useEffect(() => {
    useChromeStore.getState().set(name, { action, above, below });
  }, [name, action, above, below]);

  useEffect(() => {
    const { clear } = useChromeStore.getState();

    return () => {
      clear(name);
    };
  }, [name]);
};
