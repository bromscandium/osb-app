import { describe, expect, it } from 'bun:test';
import { eq } from 'drizzle-orm';

import * as schema from '@/lib/db/schema';
import { seedMinimal, mockLedger } from './helpers';

const { db } = mockLedger();

const { postDueRecurrences } =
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

describe('posting recurrences', () => {
  it('writes a schedule that is not automatic as a draft', async () => {
    const id = await seedRecurrence('2026-02-10T09:00:00.000Z', false);

    await postDueRecurrences(new Date('2026-02-11T00:00:00.000Z'));

    const posted = await postedFor(id);
    expect(posted).toHaveLength(1);
    expect(posted[0]?.status).toBe('draft');
  });

  it('posts each due run once when two calls overlap', async () => {
    const id = await seedRecurrence('2026-01-15T09:00:00.000Z');
    const now = new Date('2026-03-20T00:00:00.000Z');

    await Promise.all([postDueRecurrences(now), postDueRecurrences(now)]);

    expect(await postedFor(id)).toHaveLength(3);
  });
});
