import { describe, expect, it } from 'bun:test';

import { readAmount } from '@/lib/providers/notices/amount';
import { parseNotice } from '@/lib/providers/notices/parse';
import { cardIn, readNotice } from '@/lib/providers/notices/read';
import { GENERIC_ID, noticeBanks } from '@/lib/providers/notices/banks';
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
  });
});

describe('cardIn', () => {
  it('reads the mask a Ukrainian bank prints', () => {
    expect(cardIn('5*00 17:46')).toBe('5*00');
    expect(cardIn('4*42 18:09')).toBe('4*42');
  });

  it('reads a four-digit mask', () => {
    expect(cardIn('картка **4242')).toBe('4242');
    expect(cardIn('card *1234')).toBe('1234');
  });

  it('finds no card where there is none', () => {
    expect(cardIn('Оплата 250.00 UAH')).toBeNull();
  });
});

describe('readNotice', () => {
  it('reads what PrivatBank actually sends', () => {
    const held = readNotice(
      'Privat24',
      '-25Kč(53.81₴) Ресторани, кафе, бари. NTK, Praha 6\n5*00 17:46\nКешбек 2.69₴\nБал. 116.93₴',
      'UAH',
    );

    expect(held).not.toBeNull();
    expect(held?.direction).toBe('expense');
    expect(held?.amount).toBe(25);
    expect(held?.currency).toBe('CZK');
    expect(held?.accountAmount).toBe(53.81);
    expect(held?.accountCurrency).toBe('UAH');
    expect(held?.card).toBe('5*00');
    expect(held?.merchant).toContain('Ресторани');
  });

  it('does not mistake the card mask for the amount', () => {
    const held = readNotice(
      'Privat24',
      '+600₴ Зарахування переказу. 4*42 09:20 Бал. 1 713.25₴',
      'UAH',
    );

    expect(held?.direction).toBe('income');
    expect(held?.amount).toBe(600);
    expect(held?.currency).toBe('UAH');
    expect(held?.card).toBe('4*42');
  });

  it('leaves the balance out of the reckoning', () => {
    const held = readNotice(
      'Сільпо',
      'Баланс 32 777.22₴ ║ 🍞 233.78₴ Кешбек 4.67₴',
      'UAH',
    );

    expect(held?.amount).toBe(233.78);
    expect(held?.currency).toBe('UAH');
    expect(held?.merchant).toBe('Сільпо');
  });

  it('reads a purchase abroad without taking the rate for a total', () => {
    const held = readNotice(
      'BULVAR MARKET',
      'Баланс 9 862.06₴ ║ 🍞 16.00₺ 🇹🇷 Курс 4.4218₴',
      'UAH',
    );

    expect(held?.amount).toBe(16);
    expect(held?.currency).toBe('TRY');
    expect(held?.merchant).toBe('BULVAR MARKET');
  });

  it('reads the older PrivatBank line', () => {
    const held = readNotice(
      'Privat24',
      '4*42 18:09OPLATA 123.01UAH (Silpo) Bal:10409.06UAH',
      'UAH',
    );

    expect(held?.direction).toBe('expense');
    expect(held?.amount).toBe(123.01);
    expect(held?.currency).toBe('UAH');
    expect(held?.card).toBe('4*42');
    expect(held?.merchant).toContain('Silpo');
  });

  it('reads what Revolut actually sends, both sums', () => {
    const held = readNotice(
      'Cafe Prostoru',
      '🍽️ Paid CZK29 (€1.21) at Cafe Prostoru\nEUR Balance: €5,015.40',
      'EUR',
    );

    expect(held?.direction).toBe('expense');
    expect(held?.amount).toBe(29);
    expect(held?.currency).toBe('CZK');
    expect(held?.accountAmount).toBe(1.21);
    expect(held?.accountCurrency).toBe('EUR');
    expect(held?.merchant).toBe('Cafe Prostoru');
  });

  it('falls back to the account currency when the bank prints none', () => {
    const held = readNotice('monobank', 'Оплата 250.00 картка **4242', 'UAH');

    expect(held?.amount).toBe(250);
    expect(held?.currency).toBe('UAH');
  });

  it('refuses a notice that carries no money', () => {
    expect(
      readNotice('monobank', 'Вітаємо з днем народження!', 'UAH'),
    ).toBeNull();
  });

  it('refuses a figure with nothing to say it is a payment', () => {
    expect(
      readNotice('monobank', 'Знижка 20 на каву у застосунку', 'UAH'),
    ).toBeNull();
  });
});

describe('parseNotice', () => {
  it('names the bank whose app sent the notice', () => {
    expect(parseNotice(notice(), noticeBanks)?.institutionId).toBe('monobank');
  });

  it('reads a notice from an app it does not know', () => {
    const held = parseNotice(
      notice({ packageName: 'com.example.bank', text: 'Оплата 12.50 EUR' }),
      noticeBanks,
    );

    expect(held?.institutionId).toBe(GENERIC_ID);
    expect(held?.amount).toBe(12.5);
    expect(held?.currency).toBe('EUR');
  });

  it('keeps the whole text so a person can check it', () => {
    expect(parseNotice(notice(), noticeBanks)?.source).toBe(
      'monobank Оплата 250.00 UAH',
    );
  });
});
