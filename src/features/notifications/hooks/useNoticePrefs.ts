import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';

import {
  allowedByDefault,
  withChannel,
  type NoticeChannel,
  type NoticeKind,
} from '@/features/notifications/domain/kinds';
import {
  loadNoticePrefs,
  noticePrefsKey,
  NOTICE_PREFS_KEY,
} from '@/features/notifications/domain/prefs';
import { writeSetting } from '@/lib/db/repositories/settings';

export const useNoticePrefs = () => {
  const queryClient = useQueryClient();

  const { data } = useQuery({
    queryKey: noticePrefsKey,
    queryFn: loadNoticePrefs,
  });

  const prefs = data ?? allowedByDefault();

  const set = useCallback(
    async (kind: NoticeKind, channel: NoticeChannel, value: boolean) => {
      const next = withChannel(prefs, kind, channel, value);

      await writeSetting(NOTICE_PREFS_KEY, JSON.stringify(next));
      await queryClient.invalidateQueries({ queryKey: noticePrefsKey });
    },
    [prefs, queryClient],
  );

  return { prefs, set };
};
