import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';

import { getLockSettings } from '../domain/lock';

export const useScreenPrivacy = (): void => {
  const { data: settings } = useQuery({
    queryKey: ['security', 'settings'],
    queryFn: getLockSettings,
  });

  const allowed = settings?.screenshotsAllowed ?? true;

  useEffect(() => {
    if (settings === undefined) return;

    const apply = async () => {
      const capture = await import('expo-screen-capture');

      if (allowed) await capture.allowScreenCaptureAsync('osb-lock');
      else await capture.preventScreenCaptureAsync('osb-lock');
    };

    void apply();
  }, [allowed, settings]);
};
