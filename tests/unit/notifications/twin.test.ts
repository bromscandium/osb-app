import { describe, expect, it } from 'bun:test';

import {
  sameMovement,
  twinOf,
  TWIN_WINDOW_MS,
  type Movement,
  type SyncedRow,
} from '@/features/notifications/domain/twin';
import { toMicros } from '@/lib/money';
import { cardIn } from '@/lib/providers/notices/read';
import { accountFor } from '@/features/notifications/domain/links';

const notice: Movement = {
  amount: 342.6,
  currency: 'UAH',
  direction: 'expense',
  occurredAt: '2026-08-20T10:00:00.000Z',
};

const row: SyncedRow = {
  id: 'from-the-bank',
  amount: toMicros(-342.6),
  currency: 'UAH',
  occurredAt: '2026-08-20T10:00:00.000Z',
};

describe('a notice the bank has already told us about', () => {
  it('is the same movement when the figure, the sign and the hour agree', () => {
    expect(sameMovement(notice, row)).toBe(true);
  });

  it('is not the same when the sign is the other way', () => {
    expect(sameMovement({ ...notice, direction: 'income' }, row)).toBe(false);
  });

  it('is not the same in another currency', () => {
    expect(sameMovement({ ...notice, currency: 'EUR' }, row)).toBe(false);
  });

  it('is not the same for a different figure', () => {
    expect(sameMovement({ ...notice, amount: 342.61 }, row)).toBe(false);
  });

  it('holds while the bank is late, and lets go when it is a day late', () => {
    const later = (ms: number): SyncedRow => ({
      ...row,
      occurredAt: new Date(Date.parse(row.occurredAt) + ms).toISOString(),
    });

    expect(sameMovement(notice, later(TWIN_WINDOW_MS))).toBe(true);
    expect(sameMovement(notice, later(TWIN_WINDOW_MS + 1000))).toBe(false);
    expect(sameMovement(notice, later(-TWIN_WINDOW_MS))).toBe(true);
  });

  it('reads a date it cannot parse as no match', () => {
    expect(sameMovement(notice, { ...row, occurredAt: 'yesterday' })).toBe(
      false,
    );
  });

  it('finds the one row among many, or none', () => {
    const others: SyncedRow[] = [
      { ...row, id: 'other-currency', currency: 'EUR' },
      { ...row, id: 'other-amount', amount: toMicros(-42) },
      row,
    ];

    expect(twinOf(notice, others)?.id).toBe('from-the-bank');
    expect(twinOf(notice, others.slice(0, 2))).toBeNull();
    expect(twinOf(notice, [])).toBeNull();
  });
});

describe('what the parser reads as a card', () => {
  it('finds the digits after the word, wherever they sit in the line', () => {
    expect(cardIn('Оплата 342.60 UAH. Silpo. Картка *1234')).toBe('1234');
    expect(cardIn('Payment 12.50 EUR card 3344 Lidl')).toBe('3344');
    expect(cardIn('Platba 20 CZK, karta ••7788')).toBe('7788');
  });

  it('finds a masked number with no word in front of it', () => {
    expect(cardIn('Оплата 50 UAH •5678')).toBe('5678');
  });

  it('does not read a figure as a card', () => {
    expect(cardIn('Оплата 1234 UAH в ATB')).toBeNull();
    expect(cardIn('Залишок 5 120.00 UAH')).toBeNull();
  });
});

describe('which account a notice belongs to', () => {
  const links = [
    { packageName: 'com.revolut.revolut', card: null, accountId: 'eur' },
    { packageName: 'com.revolut.revolut', card: null, accountId: 'uah' },
    { packageName: 'com.revolut.revolut', card: '5*00', accountId: 'usd' },
  ];

  const accounts = [
    { id: 'eur', currency: 'EUR' },
    { id: 'uah', currency: 'UAH' },
    { id: 'usd', currency: 'USD' },
  ];

  it('picks the account whose currency the bank named', () => {
    expect(
      accountFor(links, 'com.revolut.revolut', null, {
        currency: 'UAH',
        accounts,
      }),
    ).toBe('uah');
  });

  it('lets the card win over the currency of another account', () => {
    expect(
      accountFor(links, 'com.revolut.revolut', '5*00', {
        currency: 'USD',
        accounts,
      }),
    ).toBe('usd');
  });

  it('refuses to guess when no linked account holds that currency', () => {
    expect(
      accountFor(links, 'com.revolut.revolut', null, {
        currency: 'PLN',
        accounts,
      }),
    ).toBeNull();
  });

  it('takes the only link when the bank names a foreign currency', () => {
    const one = [
      { packageName: 'com.revolut.revolut', card: null, accountId: 'eur' },
    ];

    expect(
      accountFor(one, 'com.revolut.revolut', null, {
        currency: 'CZK',
        accounts,
      }),
    ).toBe('eur');
  });

  it('takes the only link when the currency is unknown', () => {
    const one = [{ packageName: 'ua.izibank.app', card: null, accountId: 'a' }];

    expect(accountFor(one, 'ua.izibank.app', null)).toBe('a');
  });

  it('knows nothing about an app nobody linked', () => {
    expect(
      accountFor(links, 'com.example.bank', null, {
        currency: 'EUR',
        accounts,
      }),
    ).toBeNull();
  });
});
