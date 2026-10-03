import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

import {
  loadNoticePrefs,
  loadNoticeSchedule,
} from '@/features/notifications/domain/prefs';
import { timingOf } from '@/features/notifications/domain/schedule';
import { useLiveData } from '@/hooks/useLiveData';
import { draftCountQuery } from '@/lib/db/repositories/transactions';
import { readSetting, writeSetting } from '@/lib/db/repositories/settings';
import { cancelNotice, cancelTitled, scheduleEvery } from '@/lib/notify/local';
import { inEveryLanguage } from '@/lib/i18n';
import { channelFor } from '@/features/notifications/domain/channels';

const KEY = 'notifications.draftReminder';
const IDENTIFIER = 'drafts-waiting';

let settling: Promise<void> = Promise.resolve();

export const useDraftReminder = (ready: boolean): void => {
  const { t } = useTranslation();
  const { data } = useLiveData(() => draftCountQuery(), ['transactions']);

  const count = ready ? (data?.[0]?.total ?? 0) : 0;
  const waiting = count > 0;

  useEffect(() => {
    const settle = async () => {
      const title = t('notifications.draftsWaiting');
      const kept = await readSetting(KEY);
      if (kept) await cancelNotice(kept);
      await cancelNotice(IDENTIFIER);
      await cancelTitled(
        inEveryLanguage((bundle) => bundle.notifications.draftsWaiting),
      );

      const prefs = await loadNoticePrefs();

      if (!waiting || !prefs.draftsWaiting.system) {
        await writeSetting(KEY, '');
        return;
      }

      const id = await scheduleEvery(
        { title, body: t('notifications.draftsCount', { count }) },
        timingOf(await loadNoticeSchedule(), 'draftsWaiting'),
        channelFor('draftsWaiting'),
        IDENTIFIER,
      );

      await writeSetting(KEY, id ?? '');
    };

    settling = settling.then(settle).catch(() => undefined);
  }, [waiting, count, t]);
};
