import { useCallback, useEffect, useState } from 'react';

import { readSetting, writeSetting } from '@/lib/db/repositories/settings';
import {
  autoDrafting,
  AUTO_DRAFT_KEY,
} from '@/features/notifications/domain/auto-draft-pref';
import { syncBackgroundTask } from '@/features/background/register';

export const useAutoDraft = (): [
  boolean,
  (value: boolean) => Promise<void>,
] => {
  const [on, setOn] = useState(true);

  useEffect(() => {
    void readSetting(AUTO_DRAFT_KEY).then((stored) =>
      setOn(autoDrafting(stored)),
    );
  }, []);

  const change = useCallback(async (value: boolean) => {
    setOn(value);
    await writeSetting(AUTO_DRAFT_KEY, String(value));
    await syncBackgroundTask();
  }, []);

  return [on, change];
};
