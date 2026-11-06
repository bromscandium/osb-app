import { beforeEach, describe, expect, it } from 'bun:test';

import * as schema from '@/lib/db/schema';
import { toMicros, type Micros } from '@/lib/money';
import {
  failed,
  succeeded,
  type AccountProvider,
  type ExternalTx,
  type ProviderResult,
} from '@/lib/providers/types';
import { mockLedger, mockSettingsMirror, seedMinimal } from './helpers';

const { db } = mockLedger();
mockSettingsMirror();

const { createConnection, linkAccount } =
  await import('@/lib/db/repositories/connections');
const { accountProviders } = await import('@/lib/providers/registry');
const { readSetting, writeSetting } =
  await import('@/lib/db/repositories/settings');
const { syncConnection } = await import('@/features/banks/domain/sync');
const { balancesKey } = await import('@/features/banks/domain/balances');
const { backlogKey } = await import('@/features/banks/domain/backlog');

const NOW = new Date('2026-03-10T12:00:00.000Z');
const CARDS = ['a', 'b', 'c'] as const;

let balances: ProviderResult<Record<string, Micros | null>> = succeeded({});
let deferring: string | null = null;
const read: string[] = [];

const answer = (account: string): ProviderResult<ExternalTx[]> =>
  account === deferring
    ? {
        ok: false,
        error: {
          kind: 'rateLimited',
          partial: {
            rows: [],
            remaining: { from: NOW.toISOString(), to: NOW.toISOString() },
          },
        },
      }
    : succeeded([]);

const fake: AccountProvider = {
  id: 'fakebank',
  displayName: 'Fake',
  fields: [],
  fetchAccounts: () =>
    Promise.resolve(
      balances.ok
        ? succeeded(
            Object.entries(balances.value).map(([externalId, balance]) => ({
              externalId,
              name: externalId,
              currency: 'UAH',
              balance,
            })),
          )
        : balances,
    ),
  fetchTransactions: (_credentials, account) => {
    read.push(account);
    return Promise.resolve(answer(account));
  },
};

(accountProviders as AccountProvider[]).push(fake);

const { typeId } = await seedMinimal(db);
const connectionId = await createConnection({
  providerId: 'fakebank',
  institutionId: 'fake',
  label: 'Fake',
});

for (const card of CARDS) {
  const id = crypto.randomUUID();
  await db
    .insert(schema.accounts)
    .values({ id, name: card, typeId, currency: 'UAH' });
  await linkAccount(id, connectionId, card);
}

const sync = () =>
  syncConnection(
    {
      connectionId,
      providerId: 'fakebank',
      seenThrough: '2026-03-09T12:00:00.000Z',
      writeAs: 'accepted',
      table: null,
      baseCurrency: 'UAH',
      now: NOW,
    },
    {},
  );

const recorded = async (): Promise<unknown> =>
  JSON.parse((await readSetting(balancesKey(connectionId))) ?? '{}');

const all = { a: toMicros(1), b: toMicros(2), c: toMicros(3) };

beforeEach(async () => {
  await db.delete(schema.settings);
  balances = succeeded(all);
  deferring = null;
  read.length = 0;
});

describe('syncConnection balance planning', () => {
  it('reads every account never read before and records its balance', async () => {
    expect((await sync()).ok).toBe(true);

    expect(read.toSorted()).toEqual(['a', 'b', 'c']);
    expect(await recorded()).toEqual(all);
  });

  it('reads only the account whose balance moved', async () => {
    await sync();
    read.length = 0;
    balances = succeeded({ ...all, b: toMicros(5) });

    await sync();

    expect(read).toEqual(['b']);
    expect(await recorded()).toEqual({ ...all, b: toMicros(5) });
  });

  it('reads nothing when no balance moved', async () => {
    await sync();
    read.length = 0;

    expect((await sync()).ok).toBe(true);
    expect(read).toEqual([]);
  });

  it('reads an unchanged account that still has a backlog', async () => {
    await sync();
    read.length = 0;
    await writeSetting(
      backlogKey(connectionId),
      JSON.stringify({
        c: { from: '2026-03-01T00:00:00.000Z', to: '2026-03-02T00:00:00.000Z' },
      }),
    );

    await sync();

    expect(read).toEqual(['c']);
  });

  it('keeps the old balance of an account whose read was deferred', async () => {
    await sync();
    read.length = 0;
    balances = succeeded({ a: toMicros(9), b: toMicros(9), c: toMicros(9) });
    deferring = 'c';

    await sync();

    expect(await recorded()).toEqual({
      a: toMicros(9),
      b: toMicros(9),
      c: toMicros(3),
    });
  });

  it('reads every account when the balances cannot be fetched', async () => {
    await sync();
    read.length = 0;
    balances = failed('rateLimited');

    await sync();

    expect(read.toSorted()).toEqual(['a', 'b', 'c']);
    expect(await recorded()).toEqual(all);
  });

  it('reads an account the provider reports without a balance', async () => {
    await sync();
    read.length = 0;
    balances = succeeded({ ...all, a: null });

    await sync();

    expect(read).toEqual(['a']);
  });
});
