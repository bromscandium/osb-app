import { describe, expect, it } from 'bun:test';

import {
  accountFor,
  currencyFor,
  readLinks,
  withLink,
  withoutLink,
  writeLinks,
  type NoticeLink,
} from '@/features/notifications/domain/links';

const mono = 'com.ftband.mono';

const links: NoticeLink[] = [
  { packageName: mono, card: null, accountId: 'the-black-card' },
  { packageName: mono, card: '1234', accountId: 'the-white-card' },
  { packageName: 'ua.privatbank.ap24', card: null, accountId: 'privat' },
];

describe('which account a notification belongs to', () => {
  it('takes the card when the line carries one', () => {
    expect(accountFor(links, mono, '*1234')).toBe('the-white-card');
  });

  it('falls back to the bank when the card is unknown', () => {
    expect(accountFor(links, mono, '9999')).toBe('the-black-card');
    expect(accountFor(links, mono, null)).toBe('the-black-card');
  });

  it('knows nothing of a bank that was never linked', () => {
    expect(accountFor(links, 'com.tesco.clubcard', null)).toBeNull();
  });

  it('has no bank-wide answer when only a card was linked', () => {
    const one = [links[1] as NoticeLink];

    expect(accountFor(one, mono, null)).toBeNull();
    expect(accountFor(one, mono, '1234')).toBe('the-white-card');
  });
});

describe('keeping the links', () => {
  it('rides through text and back', () => {
    expect(readLinks(writeLinks(links))).toEqual(links);
  });

  it('reads nothing out of nothing, or out of rubbish', () => {
    expect(readLinks(null)).toEqual([]);
    expect(readLinks('{')).toEqual([]);
    expect(readLinks('{"a":1}')).toEqual([]);
    expect(readLinks('[{"packageName":"x"},{"accountId":"y"},3]')).toEqual([]);
  });

  it('holds the last four digits, however they were written', () => {
    const [held] = withLink([], {
      packageName: mono,
      card: '**5678',
      accountId: 'one',
    });

    expect(held?.card).toBe('5678');
  });

  it('replaces the link for the same bank and card', () => {
    const held = withLink(links, {
      packageName: mono,
      card: '1234',
      accountId: 'moved',
    });

    expect(held).toHaveLength(3);
    expect(accountFor(held, mono, '1234')).toBe('moved');
    expect(accountFor(held, mono, null)).toBe('the-black-card');
  });

  it('drops one without touching the rest', () => {
    const held = withoutLink(links, mono, '1234');

    expect(held).toHaveLength(2);
    expect(accountFor(held, mono, '1234')).toBe('the-black-card');
  });
});

describe('the currency a worldwide app falls back to', () => {
  const accounts = [
    { id: 'usd', currency: 'USD' },
    { id: 'eur', currency: 'EUR' },
  ];

  it('takes it from the account the app is linked to', () => {
    const links = [
      {
        packageName: 'com.google.android.apps.walletnfcrel',
        card: null,
        accountId: 'eur',
      },
    ];

    expect(
      currencyFor(
        links,
        'com.google.android.apps.walletnfcrel',
        accounts,
        'UAH',
      ),
    ).toBe('EUR');
  });

  it('falls back to the base currency when the links disagree', () => {
    const links = [
      { packageName: 'com.pay', card: '1111', accountId: 'usd' },
      { packageName: 'com.pay', card: '2222', accountId: 'eur' },
    ];

    expect(currencyFor(links, 'com.pay', accounts, 'UAH')).toBe('UAH');
  });

  it('holds nothing when there is no account and no base currency', () => {
    expect(currencyFor([], 'com.pay', accounts, null)).toBe(null);
  });
});
