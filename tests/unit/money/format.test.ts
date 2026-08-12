import { describe, expect, it } from 'bun:test';

import { formatMoney, formatUnsigned, toMicros } from '@/lib/money';

const digits = (text: string): string =>
  text.replace(/[^\d.,]/g, '').replace(',', '.');

describe('formatMoney', () => {
  it('gives a euro amount the two decimals a euro has', () => {
    expect(digits(formatMoney(toMicros(12.5), 'EUR', { locale: 'en' }))).toBe(
      '12.50',
    );
    expect(digits(formatMoney(toMicros(30), 'EUR', { locale: 'en' }))).toBe(
      '30.00',
    );
  });

  it('does the same for the hryvnia', () => {
    expect(digits(formatMoney(toMicros(30), 'UAH', { locale: 'en' }))).toBe(
      '30.00',
    );
  });

  it('leaves a whole-unit currency whole', () => {
    expect(digits(formatMoney(toMicros(30), 'JPY', { locale: 'en' }))).toBe(
      '30',
    );
  });

  it('keeps the sign of an expense', () => {
    expect(formatMoney(toMicros(-12.5), 'EUR', { locale: 'en' })).toContain(
      '-',
    );
  });

  it('rounds to the second decimal rather than truncating', () => {
    expect(digits(formatMoney(toMicros(1.005), 'EUR', { locale: 'en' }))).toBe(
      '1.01',
    );
  });
});

describe('formatUnsigned', () => {
  it('drops the minus from an expense', () => {
    expect(
      formatUnsigned(toMicros(-12.5), 'EUR', { locale: 'en' }),
    ).not.toContain('-');
  });

  it('leaves the number itself alone', () => {
    expect(formatUnsigned(toMicros(-12.5), 'EUR', { locale: 'en' })).toBe(
      formatMoney(toMicros(12.5), 'EUR', { locale: 'en' }),
    );
  });

  it('does not ask Intl to hide the sign, because Hermes ignores that', () => {
    expect(formatUnsigned(toMicros(-30), 'UAH', { locale: 'en' })).toBe(
      formatMoney(toMicros(30), 'UAH', { locale: 'en' }),
    );
  });

  it('leaves a positive amount unchanged', () => {
    expect(formatUnsigned(toMicros(30), 'EUR', { locale: 'en' })).toBe(
      formatMoney(toMicros(30), 'EUR', { locale: 'en' }),
    );
  });
});
