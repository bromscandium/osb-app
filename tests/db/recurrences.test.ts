import { describe, expect, it, mock } from 'bun:test';
import { eq } from 'drizzle-orm';

import * as schema from '@/lib/db/schema';
import { createTestDb, seedMinimal } from './helpers';

const { db } = createTestDb();

let commits: Promise<unknown> = Promise.resolve();

const inOneCommit = <T>(work: () => Promise<T>): Promise<T> => {
  const turn = commits.then(work);
  commits = turn.catch(() => undefined);
  return turn;
};

void mock.module('@/lib/db/client', () => ({
  db,
  inOneCommit,
  snapshotLedger: () => Promise.resolve(),
}));

const { postDueRecurrences, postNextRun, skipNextRun } =
  await import('@/lib/db/repositories/recurrences');

const { accountId } = await seedMinimal(db);

const seedRecurrence = async (nextRunAt: string, autoPost = true) => {
  const id = crypto.randomUUID();

  await db.insert(schema.recurrences).values({
    id,
    frequency: 'monthly',
    interval: 1,
    startsOn: nextRunAt,
    nextRunAt,
    autoPost,
    remindOn: false,
    remindDays: 1,
    remindHour: 12,
    remindMinute: 0,
    template: {
      type: 'expense',
      amount: -5_000_000,
      currency: 'UAH',
      accountId,
      counterAccountId: null,
      categoryId: null,
      itemsLine: null,
      note: null,
    },
  });

  return id;
};

const postedFor = async (id: string) =>
  db
    .select()
    .from(schema.transactions)
    .where(eq(schema.transactions.recurrenceId, id));

const nextOf = async (id: string) =>
  (
    await db
      .select()
      .from(schema.recurrences)
      .where(eq(schema.recurrences.id, id))
  )[0]?.nextRunAt;

describe('posting recurrences', () => {
  it('posts each due run once when two calls overlap', async () => {
    const id = await seedRecurrence('2026-01-15T09:00:00.000Z');
    const now = new Date('2026-03-20T00:00:00.000Z');

    await Promise.all([postDueRecurrences(now), postDueRecurrences(now)]);

    expect(await postedFor(id)).toHaveLength(3);
  });

  it('posts the next run of one schedule now, even when not due or automatic', async () => {
    const id = await seedRecurrence('2099-05-10T09:00:00.000Z', false);

    expect(await postNextRun(id)).toBe(1);

    const posted = await postedFor(id);
    expect(posted).toHaveLength(1);
    expect(posted[0]?.occurredAt).toBe('2099-05-10T09:00:00.000Z');
    expect(await nextOf(id)).not.toBe('2099-05-10T09:00:00.000Z');
  });

  it('skips a run that is still in the future', async () => {
    const id = await seedRecurrence('2099-05-10T09:00:00.000Z');

    await skipNextRun(id);

    const next = await nextOf(id);
    expect(next).not.toBe('2099-05-10T09:00:00.000Z');
    expect(new Date(next ?? '').getTime()).toBeGreaterThan(
      new Date('2099-05-10T09:00:00.000Z').getTime(),
    );
  });
});
