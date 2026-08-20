import { describe, expect, it } from 'bun:test';

import {
  accountFor,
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
