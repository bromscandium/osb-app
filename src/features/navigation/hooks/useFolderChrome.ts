import type { ReactNode } from 'react';
import { useEffect } from 'react';
import { useRoute } from 'expo-router';

import { useChromeStore } from '@/store/chrome';

export const useFolderChrome = (action: ReactNode): void => {
  const { name } = useRoute();

  useEffect(() => {
    useChromeStore.getState().set(name, { action });
  }, [name, action]);

  useEffect(() => {
    const { clear } = useChromeStore.getState();

    return () => {
      clear(name);
    };
  }, [name]);
};
