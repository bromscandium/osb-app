import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';

import {
  loadNoticePrefs,
  loadNoticeSchedule,
} from '@/features/notifications/domain/prefs';
import { timingOf } from '@/features/notifications/domain/schedule';
import { useLiveData } from '@/hooks/useLiveData';
import { draftCountQuery } from '@/lib/db/repositories/transactions';
import { readSetting, writeSetting } from '@/lib/db/repositories/settings';
import { cancelNotice, scheduleEvery } from '@/lib/notify/local';
import { channelFor } from '@/features/notifications/domain/channels';

const KEY = 'notifications.draftReminder';

export const useDraftReminder = (ready: boolean): void => {
  const { t } = useTranslation();
  const { data } = useLiveData(() => draftCountQuery(), ['transactions']);

  const waiting = ready && (data?.[0]?.total ?? 0) > 0;
  const held = useRef<boolean | null>(null);

  useEffect(() => {
    if (held.current === waiting) return;
    held.current = waiting;

    const settle = async () => {
      const kept = await readSetting(KEY);
      if (kept) await cancelNotice(kept);

      const prefs = await loadNoticePrefs();

      if (!waiting || !prefs.draftsWaiting.system) {
        await writeSetting(KEY, '');
        return;
      }

      const id = await scheduleEvery(
        {
          title: t('notifications.draftsWaiting'),
          body: t('notifications.draftsBody'),
        },
        timingOf(await loadNoticeSchedule(), 'draftsWaiting'),
        channelFor('draftsWaiting'),
      );

      await writeSetting(KEY, id ?? '');
    };

    void settle();
  }, [waiting, t]);
};
