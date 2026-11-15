import { describe, expect, it } from 'bun:test';

import { readPlanned, type Reader } from '@/features/banks/domain/read-planned';
import { toMicros } from '@/lib/money';
import {
  failed,
  succeeded,
  type DateRange,
  type ExternalTx,
} from '@/lib/providers/types';

const want: DateRange = {
  from: '2026-03-01T00:00:00.000Z',
  to: '2026-03-10T00:00:00.000Z',
};

const plan = (externalId: string, currency = 'UAH') => ({
  account: { externalId, currency },
  externalId,
  want,
});

const row = (externalId: string): ExternalTx => ({
  externalId,
  accountExternalId: 'x',
  amount: toMicros(-1),
  currency: 'UAH',
  occurredAt: want.from,
  description: '',
  raw: null,
});

describe('readPlanned', () => {
  it('collects every account, keyed by entry, passing its currency', async () => {
    const seen: string[] = [];
    const reads: Reader = (credentials, account) => {
      seen.push(
        `${account}:${credentials.currency ?? ''}:${credentials.token ?? ''}`,
      );
      return Promise.resolve(succeeded([row(`${account}-1`), row('same')]));
    };

    const read = await readPlanned(
      [plan('a'), plan('b', 'USD')],
      { token: 't' },
      reads,
    );

    expect(seen).toEqual(['a:UAH:t', 'b:USD:t']);
    expect(read.ok && [...read.collected.keys()]).toEqual([
      'a-1',
      'same',
      'b-1',
    ]);
    expect(read.ok && read.backlog).toEqual({});
  });

  it('stops at a hard failure', async () => {
    const read = await readPlanned([plan('a'), plan('b')], {}, () =>
      Promise.resolve(failed('credentials')),
    );

    expect(read).toEqual({ ok: false, failure: 'credentials' });
  });

  it('keeps a partial statement and leaves later accounts for next time', async () => {
    const remaining = { from: want.from, to: '2026-03-05T00:00:00.000Z' };
    const asked: string[] = [];
    const reads: Reader = (_, account) => {
      asked.push(account);
      return Promise.resolve({
        ok: false,
        error: {
          kind: 'rateLimited',
          partial: { rows: [row('kept')], remaining },
        },
      });
    };

    const read = await readPlanned([plan('a'), plan('b')], {}, reads);

    expect(asked).toEqual(['a']);
    expect(read.ok && [...read.collected.keys()]).toEqual(['kept']);
    expect(read.ok && read.backlog).toEqual({ a: remaining, b: want });
  });
});
