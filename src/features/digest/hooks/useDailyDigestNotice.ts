import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

import {
  digestEmpty,
  nextDigestAt,
} from '@/features/digest/domain/daily-digest';
import { digestLine } from '@/features/digest/domain/digest-line';
import { loadDailyDigest } from '@/features/digest/domain/load-digest';
import { channelFor } from '@/features/notifications/domain/channels';
import { loadNoticePrefs } from '@/features/notifications/domain/prefs';
import { useLiveData } from '@/hooks/useLiveData';
import { draftCountQuery } from '@/lib/db/repositories/transactions';
import { formatUnsigned } from '@/lib/money/format';
import { cancelNotice, scheduleNotice } from '@/lib/notify/local';
import { useFormattingStore } from '@/store/formatting';

const IDENTIFIER = 'daily-digest';

let settling: Promise<void> = Promise.resolve();

export const useDailyDigestNotice = (ready: boolean): void => {
  const { t, i18n } = useTranslation();
  const baseCurrency = useFormattingStore((state) => state.baseCurrency);
  const { data } = useLiveData(
    () => draftCountQuery(),
    ['transactions', 'recurrences', 'categories', 'settings'],
  );

  useEffect(() => {
    if (!ready) return;

    const settle = async () => {
      await cancelNotice(IDENTIFIER);

      const prefs = await loadNoticePrefs();
      if (!prefs.dailyDigest.system) return;

      const at = nextDigestAt(new Date());
      const digest = await loadDailyDigest(at, baseCurrency, {
        others: t('categories.other'),
        untitled: t('recurring.untitled'),
      });
      if (digestEmpty(digest)) return;

      const body = digestLine(digest, {
        yesterday: t('digest.yesterday'),
        tomorrow: t('digest.tomorrow'),
        spent: formatUnsigned(digest.spent, baseCurrency, {
          locale: i18n.language,
        }),
        drafts:
          digest.drafts > 0
            ? t('notifications.draftsCount', { count: digest.drafts })
            : null,
      });

      await scheduleNotice(
        { title: t('notifications.dailyDigest'), body },
        at,
        channelFor('dailyDigest'),
        IDENTIFIER,
      );
    };

    settling = settling.then(settle).catch(() => undefined);
  }, [ready, data, baseCurrency, t, i18n.language]);
};
