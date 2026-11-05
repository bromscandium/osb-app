import { asc, eq } from 'drizzle-orm';
import { setTransactionItems } from '@/lib/db/repositories/items';

import {
  db,
  inOneCommit,
  recurrences,
  transactions,
  type RecurrenceFrequency,
  type TransactionType,
} from '@/lib/db';
import { newId } from '@/lib/id';
import { microsFromRaw, toMicros } from '@/lib/money';
import { todayIso } from '@/lib/time';
import type { RateTable } from '@/features/rates/domain/api';
import { heldAmounts } from '@/lib/db/repositories/transactions';
import {
  dueRuns,
  followingRun,
  nextRunAfter,
  type Schedule,
} from '@/features/recurring/domain/schedule';

export interface RecurrenceTemplate {
  type: TransactionType;
  amount: number;
  currency: string;
  accountId: string;
  counterAccountId: string | null;
  categoryId: string | null;
  itemsLine: string | null;
  note: string | null;
}

export const recurrenceListQuery = () =>
  db.select().from(recurrences).orderBy(asc(recurrences.nextRunAt));

export interface RecurrenceValues {
  frequency: RecurrenceFrequency;
  interval: number;
  autoPost: boolean;
  remindOn: boolean;
  remindDays: number;
  remindHour: number;
  remindMinute: number;
  startsOn: string;
  template: RecurrenceTemplate;
}

export const createRecurrence = async (
  values: RecurrenceValues,
): Promise<string> => {
  const id = newId();

  await db.insert(recurrences).values({
    id,
    frequency: values.frequency,
    interval: values.interval,
    startsOn: values.startsOn,
    nextRunAt: values.startsOn,
    autoPost: values.autoPost,
    remindOn: values.remindOn,
    remindDays: values.remindDays,
    remindHour: values.remindHour,
    remindMinute: values.remindMinute,
    template: values.template,
  });

  return id;
};

export const updateRecurrence = (
  id: string,
  values: RecurrenceValues,
): Promise<unknown> =>
  db
    .update(recurrences)
    .set({
      frequency: values.frequency,
      interval: values.interval,
      autoPost: values.autoPost,
      remindOn: values.remindOn,
      remindDays: values.remindDays,
      remindHour: values.remindHour,
      remindMinute: values.remindMinute,
      template: values.template,
    })
    .where(eq(recurrences.id, id));

export const deleteRecurrence = (id: string): Promise<unknown> =>
  db.delete(recurrences).where(eq(recurrences.id, id));

const asSchedule = (row: typeof recurrences.$inferSelect): Schedule => ({
  frequency: row.frequency,
  interval: row.interval,
  startsOn: row.startsOn,
  endsOn: row.endsOn,
  nextRunAt: row.nextRunAt,
  occurrenceLimit: row.occurrenceLimit,
});

export interface PostedSummary {
  posted: number;
  schedules: number;
}

type RecurrenceRow = typeof recurrences.$inferSelect;

interface Rates {
  table: RateTable | null;
  baseCurrency: string;
}

const writeRuns = async (
  row: RecurrenceRow,
  runs: readonly Date[],
  now: Date,
  rates: Rates,
): Promise<void> => {
  const template = row.template as RecurrenceTemplate;

  const held = await heldAmounts(
    {
      type: template.type,
      amount: microsFromRaw(Number(template.amount)),
      currency: template.currency,
      occurredAt: now.toISOString(),
      accountId: template.accountId,
      counterAccountId: template.counterAccountId,
      categoryId: template.categoryId,
      note: template.note,
      counted: true,
      rate: null,
      baseRate: null,
      received: null,
    },
    rates.table,
    rates.baseCurrency,
  );

  const written = runs.map((run) => ({
    id: newId(),
    type: template.type,
    amount: template.amount,
    currency: template.currency,
    ...held,
    occurredAt: run.toISOString(),
    accountId: template.accountId,
    counterAccountId: template.counterAccountId,
    categoryId: template.categoryId,
    note: template.note,
    source: 'recurring' as const,
    recurrenceId: row.id,
  }));

  await db.insert(transactions).values(written);

  for (const one of written) {
    await setTransactionItems(one.id, template.itemsLine ?? null);
  }
};

const moveNextRun = (id: string, next: Date | null): Promise<unknown> =>
  db
    .update(recurrences)
    .set({ nextRunAt: next ? next.toISOString() : null })
    .where(eq(recurrences.id, id));

const readRecurrence = async (id: string): Promise<RecurrenceRow | null> => {
  const rows = await db
    .select()
    .from(recurrences)
    .where(eq(recurrences.id, id))
    .limit(1);

  return rows[0] ?? null;
};

export const postDueRecurrences = (
  now = new Date(),
  table: RateTable | null = null,
  baseCurrency = 'EUR',
): Promise<PostedSummary> =>
  inOneCommit(async () => {
    const rows = await db.select().from(recurrences);
    let posted = 0;
    let schedules = 0;

    for (const row of rows) {
      if (!row.autoPost) continue;

      const runs = dueRuns(asSchedule(row), now);
      if (runs.length === 0) continue;

      await writeRuns(row, runs, now, { table, baseCurrency });
      await moveNextRun(row.id, nextRunAfter(asSchedule(row), now));

      posted += runs.length;
      schedules += 1;
    }

    return { posted, schedules };
  });

export const postNextRun = (
  id: string,
  now = new Date(),
  table: RateTable | null = null,
  baseCurrency = 'EUR',
): Promise<number> =>
  inOneCommit(async () => {
    const row = await readRecurrence(id);
    if (!row?.nextRunAt) return 0;

    const run = new Date(row.nextRunAt);
    await writeRuns(row, [run], now, { table, baseCurrency });
    await moveNextRun(row.id, followingRun(asSchedule(row)));

    return 1;
  });

export const skipNextRun = (id: string): Promise<void> =>
  inOneCommit(async () => {
    const row = await readRecurrence(id);
    if (!row?.nextRunAt) return;

    await moveNextRun(id, followingRun(asSchedule(row)));
  });

export const defaultStart = (): string => todayIso();

export const templateAmount = (
  amount: number,
  type: TransactionType,
): number =>
  type === 'income' ? toMicros(Math.abs(amount)) : toMicros(-Math.abs(amount));
