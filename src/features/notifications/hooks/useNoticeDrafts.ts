import { useEffect } from 'react';
import { AppState } from 'react-native';

import { draftFromNotices } from '@/features/notifications/domain/auto-draft';

export const useNoticeDrafts = (ready: boolean): void => {
  useEffect(() => {
    if (!ready) return;

    const look = () => {
      void draftFromNotices(new Date()).catch(() => 0);
    };

    look();

    const woke = AppState.addEventListener('change', (next) => {
      if (next === 'active') look();
    });

    return () => woke.remove();
  }, [ready]);
};
