import { describe, expect, it } from 'bun:test';

import { fromMicros } from '@/lib/money';
import { alphaCode, minorUnits } from '@/lib/providers/iso4217';
import { fromMinorUnits } from '@/lib/providers/minor-units';
import {
  readAccounts,
  readStatement,
  statementWindows,
} from '@/lib/providers/monobank';

describe('iso 4217 numbers', () => {
  it('reads the codes a Ukrainian bank actually sends', () => {
    expect(alphaCode(980)).toBe('UAH');
    expect(alphaCode(840)).toBe('USD');
    expect(alphaCode(978)).toBe('EUR');
  });

  it('admits it does not know a code rather than inventing one', () => {
    expect(alphaCode(1)).toBeNull();
  });

  it('knows the currencies that are not written in hundredths', () => {
    expect(minorUnits('JPY')).toBe(0);
    expect(minorUnits('KWD')).toBe(3);
    expect(minorUnits('UAH')).toBe(2);
    expect(minorUnits('XYZ')).toBe(2);
  });
});

describe('fromMinorUnits', () => {
  it('turns kopiyky into micros', () => {
    expect(fromMicros(fromMinorUnits(25_000, 'UAH'))).toBe(250);
    expect(fromMicros(fromMinorUnits(-25_000, 'UAH'))).toBe(-250);
  });

  it('respects a currency with no minor unit', () => {
    expect(fromMicros(fromMinorUnits(1_000, 'JPY'))).toBe(1000);
  });

  it('respects a currency written in thousandths', () => {
    expect(fromMicros(fromMinorUnits(1_500, 'KWD'))).toBe(1.5);
  });
});

describe('readAccounts', () => {
  const payload = {
    clientId: 'abc',
    accounts: [
      {
        id: 'acc-1',
        balance: 123_45,
        creditLimit: 0,
        type: 'black',
        currencyCode: 980,
        maskedPan: ['537541******1234'],
        iban: 'UA123',
      },
      {
        id: 'acc-2',
        balance: 0,
        currencyCode: 840,
        maskedPan: [],
        iban: 'UA9',
      },
    ],
  };

  it('reads every account with a currency it understands', () => {
    const accounts = readAccounts(payload);

    expect(accounts).toHaveLength(2);
    expect(accounts[0]?.currency).toBe('UAH');
    expect(fromMicros(accounts[0]?.balance ?? (0 as never))).toBe(123.45);
  });

  it('names an account by its card, then its iban, then its currency', () => {
    const accounts = readAccounts(payload);

    expect(accounts[0]?.name).toBe('537541******1234');
    expect(accounts[1]?.name).toBe('UA9');
  });

  it('drops an account whose currency it cannot name', () => {
    expect(
      readAccounts({ accounts: [{ id: 'x', balance: 1, currencyCode: 1 }] }),
    ).toHaveLength(0);
  });

  it('says nothing about a payload that is not one', () => {
    expect(readAccounts(null)).toEqual([]);
    expect(readAccounts({ accounts: 'no' })).toEqual([]);
    expect(readAccounts([])).toEqual([]);
  });
});

describe('readStatement', () => {
  const spend = {
    id: 'tx-1',
    time: 1_770_000_000,
    description: 'SILPO',
    mcc: 5411,
    hold: false,
    amount: -25_000,
    operationAmount: -25_000,
    currencyCode: 980,
    balance: 100_000,
    counterName: 'Silpo',
  };

  it('keeps the sign the bank sent, so a spend stays a spend', () => {
    const [tx] = readStatement([spend], 'acc-1', 'UAH');

    expect(fromMicros(tx?.amount ?? (0 as never))).toBe(-250);
  });

  it('turns the epoch second into an ISO instant', () => {
    const [tx] = readStatement([spend], 'acc-1', 'UAH');

    expect(tx?.occurredAt).toBe(new Date(1_770_000_000_000).toISOString());
  });

  it('keeps the currency of the operation, not of the account', () => {
    const [tx] = readStatement(
      [
        {
          ...spend,
          currencyCode: 978,
          operationAmount: -1_000,
          amount: -45_000,
        },
      ],
      'acc-1',
      'UAH',
    );

    expect(tx?.currency).toBe('EUR');
    expect(fromMicros(tx?.amount ?? (0 as never))).toBe(-10);
  });

  it('falls back to the account currency when the operation names none', () => {
    const [tx] = readStatement(
      [{ ...spend, currencyCode: undefined, operationAmount: undefined }],
      'acc-1',
      'UAH',
    );

    expect(tx?.currency).toBe('UAH');
    expect(fromMicros(tx?.amount ?? (0 as never))).toBe(-250);
  });

  it('reads the balance after in the account currency', () => {
    const [tx] = readStatement([spend], 'acc-1', 'UAH');

    expect(fromMicros(tx?.balanceAfter ?? (0 as never))).toBe(1000);
  });

  it('gives the same transaction the same external id every time', () => {
    expect(readStatement([spend], 'acc-1', 'UAH')[0]?.externalId).toBe(
      readStatement([spend], 'acc-1', 'UAH')[0]?.externalId,
    );
  });

  it('drops a row with no id, no time or no amount', () => {
    expect(
      readStatement(
        [
          { ...spend, id: undefined },
          { ...spend, time: undefined },
        ],
        'acc-1',
        'UAH',
      ),
    ).toHaveLength(0);
  });

  it('says nothing about a payload that is not a list', () => {
    expect(readStatement({ error: 'nope' }, 'acc-1', 'UAH')).toEqual([]);
  });
});

describe('statementWindows', () => {
  it('asks for one window when the range fits', () => {
    expect(
      statementWindows({
        from: '2026-08-01T00:00:00.000Z',
        to: '2026-08-10T00:00:00.000Z',
      }),
    ).toHaveLength(1);
  });

  it('splits a range longer than the bank allows', () => {
    const windows = statementWindows({
      from: '2026-01-01T00:00:00.000Z',
      to: '2026-06-01T00:00:00.000Z',
    });

    expect(windows.length).toBeGreaterThan(1);
    expect(windows[0]?.from).toBe('2026-01-01T00:00:00.000Z');
    expect(windows[windows.length - 1]?.to).toBe('2026-06-01T00:00:00.000Z');
  });

  it('asks for nothing when the range is empty or backwards', () => {
    const at = '2026-08-01T00:00:00.000Z';

    expect(statementWindows({ from: at, to: at })).toEqual([]);
    expect(
      statementWindows({ from: at, to: '2026-07-01T00:00:00.000Z' }),
    ).toEqual([]);
    expect(statementWindows({ from: 'nope', to: at })).toEqual([]);
  });
});

describe('what the account was actually charged', () => {
  const foreign = {
    id: 'op-1',
    time: 1786000000,
    description: 'Railway',
    amount: -22415,
    operationAmount: -500,
    currencyCode: 840,
  };

  it('keeps the hryvnia the bank took alongside the dollars spent', () => {
    const [row] = readStatement([foreign], 'acc-1', 'UAH');

    expect(row?.currency).toBe('USD');
    expect(Number(row?.amount)).toBe(-5000000);
    expect(Number(row?.accountAmount)).toBe(-224150000);
  });

  it('carries the rate the bank used, not one we would look up', () => {
    const [row] = readStatement([foreign], 'acc-1', 'UAH');
    const rate =
      Math.abs(Number(row?.accountAmount)) / Math.abs(Number(row?.amount));

    expect(rate).toBeCloseTo(44.83, 2);
  });

  it('leaves it out when the account was charged in its own currency', () => {
    const [row] = readStatement(
      [{ ...foreign, operationAmount: -22415, currencyCode: 980 }],
      'acc-1',
      'UAH',
    );

    expect(row?.accountAmount).toBeUndefined();
  });
});

describe('what a statement line carries beyond the amount', () => {
  const spend = {
    id: 'tx-9',
    time: 1_770_000_000,
    description: 'SILPO',
    mcc: 5411,
    hold: false,
    amount: -25_000,
    operationAmount: -25_000,
    currencyCode: 980,
    balance: 100_000,
    counterName: 'Silpo',
    comment: 'lunch',
  };

  it('carries the merchant category code', () => {
    expect(readStatement([spend], 'acc-1', 'UAH')[0]?.mcc).toBe(5411);
  });

  it('falls back to the original code when the stated one is masked', () => {
    const masked = { ...spend, mcc: 0, originalMcc: 5812 };

    expect(readStatement([masked], 'acc-1', 'UAH')[0]?.mcc).toBe(5812);
  });

  it('falls back when the stated code is missing altogether', () => {
    const bare = { ...spend, mcc: undefined };

    expect(
      readStatement([{ ...bare, originalMcc: 5411 }], 'acc-1', 'UAH')[0]?.mcc,
    ).toBe(5411);
  });

  it('names the shop as the merchant, not as the note', () => {
    const [tx] = readStatement([spend], 'acc-1', 'UAH');

    expect(tx?.merchant).toBe('Silpo');
    expect(tx?.comment).toBe('lunch');
  });

  it('marks a held operation as pending', () => {
    const held = { ...spend, hold: true };

    expect(readStatement([held], 'acc-1', 'UAH')[0]?.pending).toBe(true);
  });

  it('leaves a settled operation unmarked', () => {
    expect(readStatement([spend], 'acc-1', 'UAH')[0]?.pending).toBeUndefined();
  });
});

describe('a monobank commission', () => {
  const withdrawal = {
    id: 'op-2',
    time: 1786000000,
    description: 'ATM',
    amount: -10100,
    operationAmount: -10000,
    currencyCode: 980,
    commissionRate: 100,
  };

  it('becomes the fee and leaves the amount without it', () => {
    const [row] = readStatement([withdrawal], 'acc-1', 'UAH');

    expect(fromMicros(row?.fee ?? fromMinorUnits(0, 'UAH'))).toBe(1);
    expect(fromMicros(row?.amount ?? fromMinorUnits(0, 'UAH'))).toBe(-100);
  });

  it('keeps the account side net of the fee when spent abroad', () => {
    const [row] = readStatement(
      [
        {
          ...withdrawal,
          amount: -22515,
          operationAmount: -500,
          currencyCode: 840,
        },
      ],
      'acc-1',
      'UAH',
    );

    expect(row?.currency).toBe('USD');
    expect(Number(row?.accountAmount)).toBe(-224150000);
    expect(Number(row?.fee)).toBe(1000000);
  });

  it('adds no fee when the bank charged none', () => {
    const [row] = readStatement(
      [{ ...withdrawal, commissionRate: 0 }],
      'acc-1',
      'UAH',
    );

    expect(row?.fee).toBeUndefined();
  });
});
