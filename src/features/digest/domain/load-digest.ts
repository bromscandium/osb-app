import { recurrenceListQuery } from '@/lib/db/repositories/recurrences';
import {
  draftCountQuery,
  transactionsBetweenQuery,
} from '@/lib/db/repositories/transactions';

import {
  dayAround,
  dueWithin,
  spentOf,
  topSlices,
  type DailyDigest,
} from './daily-digest';

export interface DigestLabels {
  others: string;
  untitled: string;
}

export const loadDailyDigest = async (
  at: Date,
  baseCurrency: string,
  labels: DigestLabels,
): Promise<DailyDigest> => {
  const yesterday = dayAround(at, -1);
  const [rows, recurring, drafts] = await Promise.all([
    transactionsBetweenQuery(yesterday.from, yesterday.to),
    recurrenceListQuery(),
    draftCountQuery(),
  ]);

  const slices = topSlices(
    rows.map((row) => ({ ...row, tagNames: [] })),
    baseCurrency,
    labels.others,
  );

  return {
    spent: spentOf(slices),
    slices,
    due: dueWithin(recurring, dayAround(at, 1), labels.untitled),
    drafts: drafts[0]?.total ?? 0,
  };
};
