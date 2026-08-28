import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';

import { loadNoticeSchedule } from '@/features/notifications/domain/prefs';
import {
  SCHEDULE_KEY,
  withTiming,
  type NoticeTiming,
} from '@/features/notifications/domain/schedule';
import type { NoticeKind } from '@/features/notifications/domain/kinds';
import { writeSetting } from '@/lib/db/repositories/settings';

export const noticeScheduleKey = ['notifications', 'schedule'];

export const useNoticeSchedule = () => {
  const queryClient = useQueryClient();

  const { data } = useQuery({
    queryKey: noticeScheduleKey,
    queryFn: loadNoticeSchedule,
  });

  const schedule = data ?? {};

  const set = useCallback(
    async (kind: NoticeKind, timing: NoticeTiming) => {
      const next = withTiming(await loadNoticeSchedule(), kind, timing);

      await writeSetting(SCHEDULE_KEY, JSON.stringify(next));
      queryClient.setQueryData(noticeScheduleKey, next);
    },
    [queryClient],
  );

  return { schedule, set };
};
