import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';

import {
  allowedByDefault,
  readPrefs,
  withChannel,
  type NoticeChannel,
  type NoticeKind,
  type NoticePrefs,
} from '@/features/notifications/domain/kinds';
import { readSetting, writeSetting } from '@/lib/db/repositories/settings';

const KEY = 'notifications.prefs';

export const noticePrefsKey = ['notifications', 'prefs'];

export const loadNoticePrefs = async (): Promise<NoticePrefs> =>
  readPrefs(await readSetting(KEY));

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

      await writeSetting(KEY, JSON.stringify(next));
      await queryClient.invalidateQueries({ queryKey: noticePrefsKey });
    },
    [prefs, queryClient],
  );

  return { prefs, set };
};
