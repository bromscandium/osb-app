import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';

import { useNoticePrefs } from '@/features/notifications/hooks/useNoticePrefs';
import { useLiveData } from '@/hooks/useLiveData';
import { draftCountQuery } from '@/lib/db/repositories/transactions';
import { readSetting, writeSetting } from '@/lib/db/repositories/settings';
import { cancelNotice, scheduleDaily } from '@/lib/notify/local';

const KEY = 'notifications.draftReminder';

export const DRAFT_REMINDER_HOUR = 12;

export const useDraftReminder = (ready: boolean): void => {
  const { t } = useTranslation();
  const { prefs } = useNoticePrefs();
  const { data } = useLiveData(() => draftCountQuery(), ['transactions']);

  const waiting = data?.[0]?.total ?? 0;
  const wanted = ready && prefs.draftsWaiting.system && waiting > 0;
  const held = useRef<boolean | null>(null);

  useEffect(() => {
    if (held.current === wanted) return;
    held.current = wanted;

    const settle = async () => {
      const kept = await readSetting(KEY);
      if (kept) await cancelNotice(kept);

      if (!wanted) {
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
  }, [wanted, t]);
};
