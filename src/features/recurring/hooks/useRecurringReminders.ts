import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';

import { useNoticePrefs } from '@/features/notifications/hooks/useNoticePrefs';
import { cancelNotice, scheduleNotice } from '@/lib/notify/local';
import { channelFor } from '@/features/notifications/domain/channels';
import { recurrenceListQuery } from '@/lib/db/repositories/recurrences';
import { readSetting, writeSetting } from '@/lib/db/repositories/settings';
import { heldIds, remindAt, remindersFor } from '../domain/reminders';
import { loadNoticeSchedule } from '@/features/notifications/domain/prefs';
import { aheadOf, timingOf } from '@/features/notifications/domain/schedule';

const HELD = 'recurring.reminderIds';

export const useRecurringReminders = (): (() => Promise<void>) => {
  const { t } = useTranslation();
  const { prefs } = useNoticePrefs();

  return useCallback(async () => {
    const [rows, stored] = await Promise.all([
      recurrenceListQuery(),
      readSetting(HELD),
    ]);

    const held = heldIds(stored);

    await Promise.all(Object.values(held).map((id) => cancelNotice(id)));

    if (!prefs.recurringDue.system) {
      await writeSetting(HELD, JSON.stringify({}));
      return;
    }

    const kept: Record<string, string> = {};

    const timing = timingOf(await loadNoticeSchedule(), 'recurringDue');

    for (const reminder of remindersFor(
      rows,
      new Date(),
      (nextRunAt) => aheadOf(nextRunAt, timing) ?? remindAt(nextRunAt),
    )) {
      const row = rows.find((entry) => entry.id === reminder.id);
      if (!row) continue;

      const template = row.template as { note?: string | null } | null;

      const id = await scheduleNotice(
        {
          title: t('notifications.recurringDue'),
          body: t('notifications.recurringDueBody', {
            name: template?.note ?? t('recurring.untitled'),
          }),
        },
        new Date(reminder.at),
        channelFor('recurringDue'),
      );

      if (id) kept[reminder.id] = id;
    }

    await writeSetting(HELD, JSON.stringify(kept));
  }, [prefs, t]);
};
