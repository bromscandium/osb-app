import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';

import { loadNoticePrefs } from '@/features/notifications/domain/prefs';
import { useLiveData } from '@/hooks/useLiveData';
import { draftCountQuery } from '@/lib/db/repositories/transactions';
import { readSetting, writeSetting } from '@/lib/db/repositories/settings';
import { cancelNotice, scheduleDaily } from '@/lib/notify/local';

const KEY = 'notifications.draftReminder';

export const DRAFT_REMINDER_HOUR = 12;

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

      const id = await scheduleDaily(
        {
          title: t('notifications.draftsWaiting'),
          body: t('notifications.draftsBody'),
        },
        DRAFT_REMINDER_HOUR,
      );

      await writeSetting(KEY, id ?? '');
    };

    void settle();
  }, [waiting, t]);
};
