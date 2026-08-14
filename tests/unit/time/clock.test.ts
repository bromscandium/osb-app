import { describe, expect, it } from 'bun:test';

import { fromTwelve, toTwelve, usesTwelve } from '@/lib/time/clock';

describe('toTwelve', () => {
  it('calls midnight twelve in the morning', () => {
    expect(toTwelve(0)).toEqual({ hour: 12, afternoon: false });
  });

  it('calls noon twelve in the afternoon', () => {
    expect(toTwelve(12)).toEqual({ hour: 12, afternoon: true });
  });

  it('reads the morning and the afternoon apart', () => {
    expect(toTwelve(9)).toEqual({ hour: 9, afternoon: false });
    expect(toTwelve(21)).toEqual({ hour: 9, afternoon: true });
  });
});

describe('fromTwelve', () => {
  it('walks back to the hour of the day', () => {
    expect(fromTwelve({ hour: 12, afternoon: false })).toBe(0);
    expect(fromTwelve({ hour: 12, afternoon: true })).toBe(12);
    expect(fromTwelve({ hour: 9, afternoon: true })).toBe(21);
  });

  it('survives a round trip on every hour', () => {
    for (let hour = 0; hour < 24; hour += 1) {
      expect(fromTwelve(toTwelve(hour))).toBe(hour);
    }
  });
});

describe('usesTwelve', () => {
  it('takes the answer it is given over the locale', () => {
    expect(usesTwelve('uk', true)).toBe(true);
    expect(usesTwelve('en-US', false)).toBe(false);
  });

  it('asks the locale when nothing was chosen', () => {
    expect(usesTwelve('en-US')).toBe(true);
    expect(usesTwelve('uk')).toBe(false);
  });
});
