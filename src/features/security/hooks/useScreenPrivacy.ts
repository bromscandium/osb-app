import { useEffect } from 'react';

import { getLockSettings } from '../domain/lock';

/**
 * Stops Android from keeping a screenshot of the app for the task switcher,
 * which otherwise shows balances to anyone holding the phone even while the
 * app itself is locked. Only applied when a lock is set — a user who wants no
 * lock has not asked to be protected from their own screen.
 */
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
