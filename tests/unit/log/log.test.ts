import { describe, expect, it } from 'bun:test';

import {
  createRing,
  drainLog,
  FILE_CAP_BYTES,
  formatEntry,
  logger,
  scrub,
  shouldRotate,
} from '@/lib/log';
import { diagnosticsHeader, diagnosticsName } from '@/lib/log/header';
import { toMicros } from '@/lib/money';

describe('a log line', () => {
  it('reads time, level, namespace, event, then fields', () => {
    expect(
      formatEntry({
        at: '2026-10-28T10:00:00.000Z',
        level: 'info',
        namespace: 'bg',
        event: 'stage.banks',
        fields: { runId: 'a1b2c3', written: 3, ok: true },
      }),
    ).toBe(
      '2026-10-28T10:00:00.000Z INFO  bg stage.banks runId=a1b2c3 written=3 ok=true',
    );
  });

  it('quotes a value with spaces and flattens newlines', () => {
    expect(
      formatEntry({
        at: 't',
        level: 'warn',
        namespace: 'app',
        event: 'e',
        fields: { why: 'two\nlines' },
      }),
    ).toBe('t WARN  app e why="two lines"');
  });

  it('lands in the ring through a logger', () => {
    drainLog();
    logger('db').error('migrations.failed', { error: 'TypeError' });

    const lines = drainLog();

    expect(lines).toHaveLength(1);
    expect(lines[0]).toContain('ERROR db migrations.failed error=TypeError');
  });

  it('refuses money at the type level', () => {
    const log = logger('app');
    // @ts-expect-error Micros is not a log field
    log.info('spent', { amount: toMicros(12) });
    drainLog();
  });
});

describe('the scrub pass', () => {
  it('hides a card number', () => {
    expect(scrub('card 4111 1111 1111 1111 used')).toBe('card [digits] used');
  });

  it('hides an IBAN', () => {
    expect(scrub('to UA213223130000026007233566001')).toBe('to [iban]');
  });

  it('hides an email', () => {
    expect(scrub('from someone.else@example.com')).toBe('from [email]');
  });

  it('hides a token', () => {
    expect(scrub('key uX3k9Qp2LmZ7vB8nR4tY6wE1sA')).toBe('key [token]');
  });

  it('leaves counts, durations and run ids alone', () => {
    expect(scrub('written=42 durationMs=1530 runId=0fa3c1')).toBe(
      'written=42 durationMs=1530 runId=0fa3c1',
    );
  });
});

describe('the ring', () => {
  it('keeps only the newest lines', () => {
    const ring = createRing(3);
    ['a', 'b', 'c', 'd'].forEach(ring.push);

    expect(ring.drain()).toEqual(['b', 'c', 'd']);
    expect(ring.size()).toBe(0);
  });
});

describe('rotation', () => {
  it('rotates once the cap would be passed', () => {
    expect(shouldRotate(FILE_CAP_BYTES - 10, 20)).toBe(true);
    expect(shouldRotate(FILE_CAP_BYTES - 30, 20)).toBe(false);
  });

  it('never rotates an empty file', () => {
    expect(shouldRotate(0, FILE_CAP_BYTES * 2)).toBe(false);
  });
});

describe('the diagnostics header', () => {
  it('names the app, the system and the device', () => {
    const at = new Date('2026-10-28T10:00:00.000Z');

    expect(
      diagnosticsHeader(
        {
          appVersion: '1.10.0',
          build: 'release',
          androidVersion: '15',
          model: 'Pixel 8',
        },
        at,
      ),
    ).toBe(
      'OSB 1.10.0 (release)\nAndroid 15\nDevice Pixel 8\nExported 2026-10-28T10:00:00.000Z\n\n',
    );
    expect(diagnosticsName(at)).toBe('osb-diagnostics-2026-10-28-10-00-00.txt');
  });
});
