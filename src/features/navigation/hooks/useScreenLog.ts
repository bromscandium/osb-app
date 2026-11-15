import { useSegments } from 'expo-router';
import { useEffect } from 'react';

import { logScreen } from '@/lib/log/ui';

export const useScreenLog = (): void => {
  const segments: readonly string[] = useSegments();
  const path = segments.join('/');

  useEffect(() => {
    logScreen(path ? path.split('/') : []);
  }, [path]);
};
