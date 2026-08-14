import { describe, expect, it } from 'bun:test';

import {
  backupFileName,
  backupFolderName,
  backupTakenAt,
  isBackupName,
  newestFirst,
} from '@/features/data/domain/backup-name';

describe('a backup name', () => {
  it('carries the moment it was taken', () => {
    expect(backupFileName('2026-08-12T21:30:05.123Z')).toBe(
      'osb-2026-08-12-21-30-05.osb',
    );
  });

  it('reads that moment back out', () => {
    expect(backupTakenAt('osb-2026-08-12-21-30-05.osb')).toBe(
      '2026-08-12T21:30:05.000Z',
    );
  });

  it('survives the round trip', () => {
    const taken = '2026-01-02T03:04:05.000Z';

    expect(backupTakenAt(backupFileName(taken))).toBe(taken);
  });

  it('refuses a name it did not write', () => {
    for (const name of [
      'osb-2026-08-12.osb',
      'osb-2026-08-12-21-30-05.json',
      'Bluecoins_2026-08-07.fydb',
      'backup.osb',
      '',
    ]) {
      expect(isBackupName(name)).toBe(false);
      expect(backupTakenAt(name)).toBeNull();
    }
  });

  it('sorts the newest to the top', () => {
    const names = [
      'osb-2026-01-02-03-04-05.osb',
      'osb-2026-08-12-21-30-05.osb',
      'osb-2025-12-31-23-59-59.osb',
    ];

    expect([...names].sort(newestFirst)).toEqual([
      'osb-2026-08-12-21-30-05.osb',
      'osb-2026-01-02-03-04-05.osb',
      'osb-2025-12-31-23-59-59.osb',
    ]);
  });

  it('orders two backups taken a second apart', () => {
    expect(
      newestFirst('osb-2026-08-12-21-30-05.osb', 'osb-2026-08-12-21-30-06.osb'),
    ).toBeGreaterThan(0);
  });
});

describe('a backup folder', () => {
  it('is named for its moment, without an extension', () => {
    expect(backupFolderName('2026-08-12T21:30:05.123Z')).toBe(
      'osb-2026-08-12-21-30-05',
    );
  });

  it('is recognised the same way a file is', () => {
    expect(isBackupName('osb-2026-08-12-21-30-05')).toBe(true);
    expect(backupTakenAt('osb-2026-08-12-21-30-05')).toBe(
      '2026-08-12T21:30:05.000Z',
    );
  });

  it('still recognises the older single file', () => {
    expect(isBackupName('osb-2026-08-12-21-30-05.osb')).toBe(true);
  });

  it('sorts folders and files together, newest first', () => {
    expect(
      ['osb-2026-01-02-03-04-05', 'osb-2026-08-12-21-30-05.osb'].sort(
        newestFirst,
      )[0],
    ).toBe('osb-2026-08-12-21-30-05.osb');
  });
});
