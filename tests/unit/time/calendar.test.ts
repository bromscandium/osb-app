import { describe, expect, it } from 'bun:test';

import { addMonths, startOfDay, startOfMonth, startOfWeek } from '@/lib/time';

const shape = (date: Date) => [
  date.getFullYear(),
  date.getMonth(),
  date.getDate(),
  date.getHours(),
  date.getMinutes(),
];

describe('the start of a day', () => {
  it('is midnight of that day', () => {
    expect(shape(startOfDay(new Date(2026, 9, 28, 17, 45)))).toEqual([
      2026, 9, 28, 0, 0,
    ]);
  });
});

describe('the start of a week', () => {
  it('is the Monday before a Sunday', () => {
    expect(shape(startOfWeek(new Date(2026, 10, 1, 23, 0)))).toEqual([
      2026, 9, 26, 0, 0,
    ]);
  });

  it('is the Monday itself on a Monday', () => {
    expect(shape(startOfWeek(new Date(2026, 9, 26, 9, 0)))).toEqual([
      2026, 9, 26, 0, 0,
    ]);
  });

  it('is the Monday before a Wednesday', () => {
    expect(shape(startOfWeek(new Date(2026, 9, 28, 12, 0)))).toEqual([
      2026, 9, 26, 0, 0,
    ]);
  });

  it('crosses into the previous year', () => {
    expect(shape(startOfWeek(new Date(2027, 0, 1, 8, 0)))).toEqual([
      2026, 11, 28, 0, 0,
    ]);
  });
});

describe('the start of a month', () => {
  it('is the first at midnight', () => {
    expect(shape(startOfMonth(new Date(2026, 9, 28, 17, 45)))).toEqual([
      2026, 9, 1, 0, 0,
    ]);
  });
});

describe('moving by months', () => {
  it('steps forward into the next year', () => {
    expect(shape(addMonths(new Date(2026, 11, 15), 1))).toEqual([
      2027, 0, 1, 0, 0,
    ]);
  });

  it('steps back into the previous year', () => {
    expect(shape(addMonths(new Date(2027, 0, 31), -1))).toEqual([
      2026, 11, 1, 0, 0,
    ]);
  });

  it('lands on the first even from the last day of a long month', () => {
    expect(shape(addMonths(new Date(2026, 0, 31), 1))).toEqual([
      2026, 1, 1, 0, 0,
    ]);
  });
});
