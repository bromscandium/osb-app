import { describe, expect, it } from 'bun:test';

import { formatBytes } from '@/lib/format/bytes';

describe('formatBytes', () => {
  it('leaves small sizes in bytes, whole', () => {
    expect(formatBytes(512, 'en')).toBe('512 B');
  });

  it('climbs to the unit that reads best', () => {
    expect(formatBytes(41_943_040, 'en')).toBe('40.0 MB');
  });

  it('drops the decimal once the figure is large enough to carry itself', () => {
    expect(formatBytes(157_286_400, 'en')).toBe('150 MB');
  });

  it('stops climbing at gigabytes', () => {
    expect(formatBytes(5 * 1024 ** 4, 'en')).toContain('GB');
  });

  it('reads zero rather than nothing', () => {
    expect(formatBytes(0, 'en')).toBe('0 B');
  });

  it('refuses to report a negative size', () => {
    expect(formatBytes(-100, 'en')).toBe('0 B');
  });
});
