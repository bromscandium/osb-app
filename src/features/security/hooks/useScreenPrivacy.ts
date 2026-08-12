import { useEffect } from 'react';

import { getLockSettings } from '../domain/lock';

export const useScreenPrivacy = (): void => {
  useEffect(() => {
    let active = true;

    const apply = async () => {
      const capture = await import('expo-screen-capture');
      const settings = await getLockSettings();

      if (!active) return;

      if (settings.lockEnabled && settings.hasSecret) {
        await capture.preventScreenCaptureAsync('osb-lock');
      } else {
        await capture.allowScreenCaptureAsync('osb-lock');
      }
    };

    void apply();

    return () => {
      active = false;
    };
  }, []);
};
