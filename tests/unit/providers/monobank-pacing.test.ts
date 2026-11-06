import { describe, expect, it } from 'bun:test';

import {
  MONOBANK_CLIENT_INFO_GAP_MS,
  MONOBANK_PAGE_ROWS,
  MONOBANK_STATEMENT_GAP_MS,
  monobankProvider,
  nextPage,
  type MonobankDeps,
} from '@/lib/providers/monobank';

interface Fake {
  deps: MonobankDeps;
  calls: { url: string; at: number }[];
}

const statementRow = (id: string, time: number) => ({
  id,
  time,
  amount: -100,
  currencyCode: 980,
  description: id,
});

const json = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), { status });

const fake = (
  answer: (url: string, index: number) => Response,
  maxWaitMs = 120_000,
): Fake => {
  let clock = 1_000_000;
  const calls: { url: string; at: number }[] = [];

  return {
    calls,
    deps: {
      now: () => clock,
      sleep: (ms) => {
        clock += ms;
        return Promise.resolve();
      },
      fetch: (url) => {
        calls.push({ url, at: clock });
        return Promise.resolve(answer(url, calls.length - 1));
      },
      maxWaitMs,
    },
  };
};

const range = {
  from: '2026-10-01T00:00:00.000Z',
  to: '2026-10-10T00:00:00.000Z',
};

const credentials = { token: 't', currency: 'UAH' };

describe('monobank statement pacing', () => {
  it('spaces statement calls for two accounts at least a minute apart', async () => {
    const { deps, calls } = fake(() => json([]));
    const provider = monobankProvider(deps);

    await provider.fetchTransactions?.(credentials, 'a', range);
    await provider.fetchTransactions?.(credentials, 'b', range);

    expect(calls).toHaveLength(2);
    expect(calls[1]!.at - calls[0]!.at).toBeGreaterThanOrEqual(
      MONOBANK_STATEMENT_GAP_MS,
    );
  });

  it('defers instead of waiting past its budget, keeping what is left', async () => {
    const { deps, calls } = fake(() => json([]), 10_000);
    const provider = monobankProvider(deps);

    await provider.fetchTransactions?.(credentials, 'a', range);
    const second = await provider.fetchTransactions?.(credentials, 'b', range);

    expect(calls).toHaveLength(1);
    expect(second?.ok).toBe(false);
    if (second?.ok !== false) return;
    expect(second.error.kind).toBe('rateLimited');
    expect(second.error.partial?.remaining).toEqual(range);
  });

  it('backs off after a 429 and retries the same window', async () => {
    const { deps, calls } = fake((_, index) =>
      index === 0
        ? json({ errorDescription: 'Too many requests' }, 429)
        : json([statementRow('x', 1_759_300_000)]),
    );

    const result = await monobankProvider(deps).fetchTransactions?.(
      credentials,
      'a',
      range,
    );

    expect(calls).toHaveLength(2);
    expect(calls[0]!.url).toBe(calls[1]!.url);
    expect(calls[1]!.at - calls[0]!.at).toBeGreaterThanOrEqual(
      MONOBANK_STATEMENT_GAP_MS,
    );
    expect(result?.ok && result.value.map((row) => row.externalId)).toEqual([
      'x',
    ]);
  });

  it('pages a full window down from its oldest row', async () => {
    const top = Date.parse(range.to) / 1000;
    const full = Array.from({ length: MONOBANK_PAGE_ROWS }, (_, index) =>
      statementRow(`n${index}`, top - index),
    );
    const { deps, calls } = fake((_, index) =>
      index === 0 ? json(full) : json([statementRow('old', top - 10_000)]),
    );

    const result = await monobankProvider(deps).fetchTransactions?.(
      credentials,
      'a',
      range,
    );

    expect(calls).toHaveLength(2);
    expect(calls[1]!.url.endsWith(`/${top - MONOBANK_PAGE_ROWS}`)).toBe(true);
    expect(result?.ok && result.value).toHaveLength(MONOBANK_PAGE_ROWS + 1);
  });

  it('stops paging once a page is short', () => {
    expect(nextPage(range, [statementRow('x', 1)])).toBeNull();
  });
});

describe('monobank client-info', () => {
  it('answers a repeat within the limit from the last listing', async () => {
    const { deps, calls } = fake(() =>
      json({ accounts: [{ id: 'a', balance: 100, currencyCode: 980 }] }),
    );
    const provider = monobankProvider(deps);

    const first = await provider.fetchAccounts(credentials);
    const again = await provider.fetchAccounts(credentials);
    expect(again).toEqual(first);
    expect(calls).toHaveLength(1);

    await deps.sleep(MONOBANK_CLIENT_INFO_GAP_MS);
    await provider.fetchAccounts(credentials);
    expect(calls).toHaveLength(2);
  });

  it('does not keep a failed listing', async () => {
    const { deps, calls } = fake(() => json({}, 429));
    const provider = monobankProvider(deps);

    await provider.fetchAccounts(credentials);
    await provider.fetchAccounts(credentials);
    expect(calls).toHaveLength(2);
  });
});
