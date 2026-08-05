import { describe, expect, it } from 'bun:test';

import { IANA_TIME_ZONES } from '@/features/appearance/time-zones';
import { availableTimeZones, deviceTimeZone } from '@/lib/time/display';

describe('time zones', () => {
  const zones = availableTimeZones();

  it('offers the whole IANA database, not just the device', () => {
    expect(zones.length).toBeGreaterThan(400);
  });

  it('names each zone once', () => {
    expect(new Set(zones).size).toBe(zones.length);
  });

  it('always includes the device zone', () => {
    expect(zones).toContain(deviceTimeZone());
  });

  it('offers zones Intl can actually format in', () => {
    for (const zone of [
      'Europe/Kyiv',
      'America/New_York',
      'Asia/Tokyo',
      'UTC',
    ]) {
      expect(zones).toContain(zone);
      expect(() =>
        new Intl.DateTimeFormat('en', { timeZone: zone }).format(new Date(0)),
      ).not.toThrow();
    }
  });

  it('carries no blanks the picker would render as an empty row', () => {
    for (const zone of IANA_TIME_ZONES) {
      expect(zone.trim()).toBe(zone);
      expect(zone.length).toBeGreaterThan(0);
    }
  });
});
