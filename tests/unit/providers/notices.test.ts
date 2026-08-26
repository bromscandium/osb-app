import { describe, expect, it } from 'bun:test';

import { readAmount } from '@/lib/providers/notices/amount';
import { currencyFrom, parseNotice } from '@/lib/providers/notices/parse';
import { GENERIC_ID, noticeTemplates } from '@/lib/providers/notices/templates';
import type { Notice } from '@/lib/providers/notices/types';

const notice = (over: Partial<Notice> = {}): Notice => ({
  packageName: 'com.ftband.mono',
  title: 'monobank',
  text: 'Оплата 250.00 UAH',
  postedAt: '2026-08-14T09:00:00.000Z',
  ...over,
});

describe('readAmount', () => {
  it('reads a plain amount', () => {
    expect(readAmount('250.00')).toBe(250);
    expect(readAmount('7')).toBe(7);
  });

  it('reads the comma a European keyboard writes', () => {
    expect(readAmount('1234,56')).toBe(1234.56);
  });

  it('reads a thousands separator without eating the decimals', () => {
    expect(readAmount('1 234,56')).toBe(1234.56);
    expect(readAmount('1,234.56')).toBe(1234.56);
    expect(readAmount('1.234,56')).toBe(1234.56);
    expect(readAmount('12 345')).toBe(12345);
  });

  it('treats a group of three after a separator as thousands, not decimals', () => {
    expect(readAmount('1,234')).toBe(1234);
    expect(readAmount('1.234')).toBe(1234);
  });

  it('refuses what is not a positive amount', () => {
    expect(readAmount('')).toBeNull();
    expect(readAmount('abc')).toBeNull();
    expect(readAmount('0')).toBeNull();
    expect(readAmount('0.00')).toBeNull();
  });
});

describe('currencyFrom', () => {
  it('reads the symbols a notification actually uses', () => {
    expect(currencyFrom('₴', 'EUR')).toBe('UAH');
    expect(currencyFrom('€', 'UAH')).toBe('EUR');
    expect(currencyFrom('грн', 'EUR')).toBe('UAH');
  });

  it('takes a three-letter code as written', () => {
    expect(currencyFrom('usd', 'UAH')).toBe('USD');
  });

  it('falls back to the account currency rather than inventing one', () => {
    expect(currencyFrom(null, 'UAH')).toBe('UAH');
    expect(currencyFrom('rubbish', 'UAH')).toBe('UAH');
  });
});

describe('parseNotice', () => {
  it('says nothing about an app that writes no money', () => {
    expect(
      parseNotice(
        notice({
          packageName: 'com.tesco.clubcard',
          text: 'Your points are ready',
        }),
        noticeTemplates,
      ),
    ).toBeNull();
  });

  it('says nothing about a notification with no amount in it', () => {
    expect(
      parseNotice(notice({ text: 'Ваш баланс оновлено' }), noticeTemplates),
    ).toBeNull();
  });

  it('reads a Ukrainian card payment', () => {
    const parsed = parseNotice(
      notice({ text: 'Оплата 250.00 UAH, SILPO' }),
      noticeTemplates,
    );

    expect(parsed?.direction).toBe('expense');
    expect(parsed?.amount).toBe(250);
    expect(parsed?.currency).toBe('UAH');
    expect(parsed?.institutionId).toBe('monobank');
  });

  it('tells an arrival from a spend', () => {
    const parsed = parseNotice(
      notice({ text: 'Зарахування 5 000,00 UAH' }),
      noticeTemplates,
    );

    expect(parsed?.direction).toBe('income');
    expect(parsed?.amount).toBe(5000);
  });

  it('keeps the moment the notification arrived', () => {
    expect(parseNotice(notice(), noticeTemplates)?.occurredAt).toBe(
      '2026-08-14T09:00:00.000Z',
    );
  });

  it('reads a Revolut spend in euros', () => {
    const parsed = parseNotice(
      notice({
        packageName: 'com.revolut.revolut',
        title: 'Revolut',
        text: 'You spent €12.50 at Tesco',
      }),
      noticeTemplates,
    );

    expect(parsed?.direction).toBe('expense');
    expect(parsed?.amount).toBe(12.5);
    expect(parsed?.currency).toBe('EUR');
    expect(parsed?.institutionId).toBe('revolut');
    expect(parsed?.merchant).toBe('Tesco');
  });

  it('keeps the shop when the notification names one', () => {
    expect(
      parseNotice(notice({ text: 'Оплата 250.00 UAH, SILPO' }), noticeTemplates)
        ?.merchant,
    ).toBe('SILPO');
  });

  it('keeps the last four digits of the card, however it is masked', () => {
    expect(
      parseNotice(
        notice({ text: 'Оплата 250.00 UAH картка *1234, SILPO' }),
        noticeTemplates,
      )?.card,
    ).toBe('1234');
  });

  it('reads a Slovak card payment', () => {
    const parsed = parseNotice(
      notice({
        packageName: 'eu.tatrabanka.mtb',
        title: 'Tatra banka',
        text: 'Platba kartou 12,50 EUR',
      }),
      noticeTemplates,
    );

    expect(parsed?.amount).toBe(12.5);
    expect(parsed?.currency).toBe('EUR');
  });

  it('falls back to the template currency when none is written', () => {
    const parsed = parseNotice(
      notice({ text: 'Оплата 250.00 грн' }),
      noticeTemplates,
    );

    expect(parsed?.currency).toBe('UAH');
  });
});

describe('a bank nobody wrote a template for', () => {
  it('still reads what was spent', () => {
    const parsed = parseNotice(
      notice({
        packageName: 'com.some.bank',
        title: 'Some Bank',
        text: 'Payment 25.40 EUR at Billa',
      }),
      noticeTemplates,
    );

    expect(parsed?.institutionId).toBe(GENERIC_ID);
    expect(parsed?.direction).toBe('expense');
    expect(parsed?.amount).toBe(25.4);
    expect(parsed?.currency).toBe('EUR');
  });

  it('still reads what came in', () => {
    const parsed = parseNotice(
      notice({
        packageName: 'com.some.bank',
        title: 'Some Bank',
        text: 'Надходження 1 200,00 UAH',
      }),
      noticeTemplates,
    );

    expect(parsed?.direction).toBe('income');
    expect(parsed?.amount).toBe(1200);
  });

  it('keeps a named bank on its own template', () => {
    const parsed = parseNotice(notice(), noticeTemplates);

    expect(parsed?.institutionId).toBe('monobank');
  });

  it('says nothing when there is no money in the text', () => {
    expect(
      parseNotice(
        notice({ packageName: 'com.some.bank', text: 'Hello there' }),
        noticeTemplates,
      ),
    ).toBeNull();
  });
});

describe('a Revolut notification that leads with the amount', () => {
  const revolut = (text: string) =>
    parseNotice(
      notice({ packageName: 'com.revolut.revolut', title: 'Revolut', text }),
      noticeTemplates,
    );

  it('reads a spend written the other way round', () => {
    const parsed = revolut('€12.50 spent at Tesco');

    expect(parsed?.direction).toBe('expense');
    expect(parsed?.amount).toBe(12.5);
    expect(parsed?.currency).toBe('EUR');
    expect(parsed?.merchant).toBe('Tesco');
  });

  it('reads money arriving the other way round', () => {
    const parsed = revolut('€40 received from Anna');

    expect(parsed?.direction).toBe('income');
    expect(parsed?.amount).toBe(40);
  });

  it('still reads the wording it always did', () => {
    expect(revolut('You spent €12.50 at Tesco')?.direction).toBe('expense');
    expect(revolut('Payment to Netflix €9.99')?.direction).toBe('expense');
  });
});
