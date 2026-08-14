import { describe, expect, it } from 'bun:test';

import { fromMicros } from '@/lib/money';
import {
  decimalMicros,
  readBalances,
  readTransfers,
  sign,
  transferWindows,
} from '@/lib/providers/binance';

describe('sign', () => {
  it('matches the signature in the exchange documentation', () => {
    const query =
      'symbol=LTCBTC&side=BUY&type=LIMIT&timeInForce=GTC&quantity=1&price=0.1&recvWindow=5000&timestamp=1499827319559';

    expect(
      sign(
        query,
        'NhqPtmdSJYdKjVHjA7PZj4Mge3R5YNiP1e3UZjInClVN65XAbvqqM6A7H5fATj0j',
      ),
    ).toBe('c8db56825ae71d6d79447849e617115f4a920fa2acdcab2b053c4b2838bd6b71');
  });

  it('gives a different signature for a different secret', () => {
    expect(sign('a=1', 'one')).not.toBe(sign('a=1', 'two'));
  });
});

describe('decimalMicros', () => {
  it('reads the decimal string the exchange sends', () => {
    expect(decimalMicros('1.50000000')).toBe(1_500_000);
    expect(decimalMicros('0.00000100')).toBe(1);
    expect(decimalMicros('123')).toBe(123_000_000);
  });

  it('keeps a negative', () => {
    expect(decimalMicros('-2.5')).toBe(-2_500_000);
  });

  it('refuses what is not a number', () => {
    expect(decimalMicros('')).toBeNull();
    expect(decimalMicros('1.2.3')).toBeNull();
    expect(decimalMicros('abc')).toBeNull();
  });
});

describe('readBalances', () => {
  const payload = {
    balances: [
      { asset: 'BTC', free: '0.50000000', locked: '0.00000000' },
      { asset: 'USDT', free: '0.00000000', locked: '0.00000000' },
      { asset: 'ETH', free: '1.00000000', locked: '2.00000000' },
    ],
  };

  it('keeps only the assets that are actually held', () => {
    const accounts = readBalances(payload);

    expect(accounts.map((account) => account.currency)).toEqual(['BTC', 'ETH']);
  });

  it('counts what is locked as held, because it still belongs to you', () => {
    const eth = readBalances(payload).find(
      (account) => account.currency === 'ETH',
    );

    expect(fromMicros(eth?.balance ?? (0 as never))).toBe(3);
  });

  it('says nothing about a payload that is not one', () => {
    expect(readBalances(null)).toEqual([]);
    expect(readBalances({ balances: 'no' })).toEqual([]);
  });
});

describe('readTransfers', () => {
  const deposit = {
    id: 'dep-1',
    coin: 'BTC',
    amount: '0.10000000',
    insertTime: 1_770_000_000_000,
    network: 'BTC',
  };

  it('makes a deposit positive and a withdrawal negative', () => {
    expect(
      fromMicros(readTransfers([deposit], 'in')[0]?.amount ?? (0 as never)),
    ).toBe(0.1);
    expect(
      fromMicros(readTransfers([deposit], 'out')[0]?.amount ?? (0 as never)),
    ).toBe(-0.1);
  });

  it('keeps the two directions apart in the external id', () => {
    expect(readTransfers([deposit], 'in')[0]?.externalId).not.toBe(
      readTransfers([deposit], 'out')[0]?.externalId,
    );
  });

  it('reads the withdrawal timestamp, which arrives as text', () => {
    const [tx] = readTransfers(
      [{ id: 'w', coin: 'BTC', amount: '1', applyTime: '2026-08-14 09:00:00' }],
      'out',
    );

    expect(tx?.occurredAt).toBe('2026-08-14T09:00:00.000Z');
  });

  it('drops a row missing anything it needs', () => {
    expect(readTransfers([{ coin: 'BTC', amount: '1' }], 'in')).toEqual([]);
    expect(readTransfers('nope', 'in')).toEqual([]);
  });
});

describe('transferWindows', () => {
  it('splits a range longer than the exchange allows', () => {
    const windows = transferWindows({
      from: '2025-01-01T00:00:00.000Z',
      to: '2026-01-01T00:00:00.000Z',
    });

    expect(windows.length).toBeGreaterThan(1);
    expect(windows[windows.length - 1]?.to).toBe('2026-01-01T00:00:00.000Z');
  });
});
