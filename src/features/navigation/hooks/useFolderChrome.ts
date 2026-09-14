import type { ReactNode } from 'react';
import { useEffect } from 'react';
import { useRoute } from 'expo-router';

import { useChromeStore } from '@/store/chrome';

export const useFolderChrome = (
  action: ReactNode,
  below: ReactNode = null,
  above: ReactNode = null,
  shape = '',
): void => {
  const { name } = useRoute();

  useEffect(() => {
    useChromeStore.getState().set(name, { action, above, below, shape });
  }, [name, action, above, below, shape]);

  useEffect(() => {
    const { clear } = useChromeStore.getState();

    return () => {
      clear(name);
    };
  }, [name]);
};
