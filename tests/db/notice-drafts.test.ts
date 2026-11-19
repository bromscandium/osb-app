import { beforeEach, describe, expect, it, mock } from 'bun:test';
import { eq } from 'drizzle-orm';

import * as schema from '@/lib/db/schema';
import { toMicros } from '@/lib/money';
import {
  mockLedger,
  mockSecrets,
  mockSettingsMirror,
  seedMinimal,
} from './helpers';

const { db } = mockLedger();
mockSettingsMirror();
mockSecrets();

void mock.module('expo-localization', () => ({
  getLocales: () => [{ languageTag: 'en-US', languageCode: 'en' }],
}));

void mock.module('@modules/osb-notices', () => ({
  drainNotices: () => Promise.resolve([]),
  learningNotices: () => false,
  learnNotices: () => false,
  noticesAvailable: () => false,
  noticesGranted: () => false,
  openNoticeSettings: () => undefined,
  watchNoticesFrom: () => undefined,
  installedApps: () => [],
  appIcon: () => Promise.resolve(null),
  launchableApps: () => Promise.resolve([]),
}));

const { draftFromNotices } =
  await import('@/features/notifications/domain/auto-draft');

const { accountId } = await seedMinimal(db);

const MONO = 'com.ftband.mono';
const NOW = new Date('2026-08-14T12:00:00.000Z');

const setting = (key: string, value: string) =>
  db.insert(schema.settings).values({ key, value });

const linkMono = () =>
  setting(
    'notices.links',
    JSON.stringify([{ packageName: MONO, card: null, accountId }]),
  );

const caught = async (packageName: string, text: string, postedAt: string) => {
  const id = crypto.randomUUID();

  await db
    .insert(schema.notices)
    .values({ id, packageName, title: 'bank', body: text, postedAt });

  return id;
};

const noticeRow = async (id: string) => {
  const [row] = await db
    .select()
    .from(schema.notices)
    .where(eq(schema.notices.id, id));

  return row;
};

beforeEach(async () => {
  await db.delete(schema.notices);
  await db.delete(schema.transactions);
  await db.delete(schema.settings);
});

describe('draftFromNotices', () => {
  it('drafts nothing while auto-drafting is off', async () => {
    await setting('notices.autoDraft', 'false');
    await linkMono();
    await caught(MONO, 'Оплата 250.00 UAH', '2026-08-14T09:00:00.000Z');

    expect(await draftFromNotices(NOW)).toBe(0);
  });

  it('drafts nothing without a linked app or a waiting notice', async () => {
    await caught(MONO, 'Оплата 250.00 UAH', '2026-08-14T09:00:00.000Z');
    expect(await draftFromNotices(NOW)).toBe(0);

    await db.delete(schema.notices);
    await linkMono();
    expect(await draftFromNotices(NOW)).toBe(0);
  });

  it('drafts a linked payment once and marks its twin handled', async () => {
    await linkMono();
    const first = await caught(
      MONO,
      'Оплата 250.00 UAH',
      '2026-08-14T09:00:00.000Z',
    );
    const twin = await caught(
      MONO,
      'Оплата 250.00 UAH ',
      '2026-08-14T09:00:30.000Z',
    );

    expect(await draftFromNotices(NOW)).toBe(1);

    const rows = await db.select().from(schema.transactions);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      type: 'expense',
      amount: toMicros(-250),
      currency: 'UAH',
      accountId,
      status: 'draft',
      source: 'notice',
    });

    const drafted = rows[0]?.id;
    expect((await noticeRow(first))?.transactionId).toBe(drafted);
    expect((await noticeRow(twin))?.transactionId).toBe(drafted);
    expect((await noticeRow(twin))?.handledAt).not.toBeNull();
  });

  it('skips a notice from an app linked to no account', async () => {
    await linkMono();
    const stray = await caught(
      'ua.com.abank',
      'Оплата 99.00 UAH',
      '2026-08-14T09:00:00.000Z',
    );

    expect(await draftFromNotices(NOW)).toBe(0);
    expect(await db.select().from(schema.transactions)).toEqual([]);
    expect((await noticeRow(stray))?.handledAt ?? null).toBeNull();
  });

  it('shares one run between callers', async () => {
    await linkMono();
    await caught(MONO, 'Оплата 10.00 UAH', '2026-08-14T09:00:00.000Z');

    const [one, two] = await Promise.all([
      draftFromNotices(NOW),
      draftFromNotices(NOW),
    ]);

    expect([one, two]).toEqual([1, 1]);
  });
});
