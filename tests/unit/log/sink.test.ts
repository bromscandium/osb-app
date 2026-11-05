import { beforeEach, describe, expect, it, mock } from 'bun:test';

const disk = new Map<string, string>();
const folders = new Set<string>();
const broken = { writes: false };

const pathOf = (parent: { uri: string } | string, name: string): string =>
  `${typeof parent === 'string' ? parent : parent.uri}/${name}`;

class FakeDirectory {
  readonly uri: string;

  constructor(parent: { uri: string } | string, name: string) {
    this.uri = pathOf(parent, name);
  }

  get exists(): boolean {
    return folders.has(this.uri);
  }

  create(): void {
    folders.add(this.uri);
  }
}

class FakeFile {
  readonly uri: string;

  constructor(parent: { uri: string }, name: string) {
    this.uri = pathOf(parent, name);
  }

  get exists(): boolean {
    return disk.has(this.uri);
  }

  get size(): number | null {
    const text = disk.get(this.uri);
    return text === undefined ? null : new TextEncoder().encode(text).length;
  }

  create(): void {
    disk.set(this.uri, '');
  }

  delete(): void {
    disk.delete(this.uri);
  }

  moveSync(target: FakeFile): void {
    disk.set(target.uri, disk.get(this.uri) ?? '');
    disk.delete(this.uri);
  }

  writeSync(text: string, options: { append: boolean }): void {
    if (broken.writes) throw new Error('disk full');
    disk.set(
      this.uri,
      (options.append ? (disk.get(this.uri) ?? '') : '') + text,
    );
  }

  textSync(): string {
    return disk.get(this.uri) ?? '';
  }
}

void mock.module('expo-file-system', () => ({
  Directory: FakeDirectory,
  File: FakeFile,
  Paths: { document: 'doc' },
}));

const { FILE_CAP_BYTES, drainLog, logger } = await import('@/lib/log');
const { flushLog, readLogText } = await import('@/lib/log/sink');

const CURRENT = 'doc/logs/osb.log';
const PREVIOUS = 'doc/logs/osb.1.log';

const log = logger('app');

beforeEach(() => {
  drainLog();
  disk.clear();
  folders.clear();
  broken.writes = false;
});

describe('flushLog', () => {
  it('does nothing when no line is waiting', () => {
    flushLog();

    expect(disk.size).toBe(0);
  });

  it('appends waiting lines to the current file', () => {
    log.info('first');
    flushLog();
    log.warn('second');
    flushLog();

    const text = disk.get(CURRENT) ?? '';
    expect(text.split('\n').filter(Boolean)).toHaveLength(2);
    expect(text).toContain('first');
    expect(text.endsWith('second\n')).toBe(true);
    expect(folders.has('doc/logs')).toBe(true);
  });

  it('rotates a full file into the previous one, replacing it', () => {
    disk.set(PREVIOUS, 'oldest\n');
    disk.set(CURRENT, 'x'.repeat(FILE_CAP_BYTES));

    log.info('fresh');
    flushLog();

    expect(disk.get(PREVIOUS)).toBe('x'.repeat(FILE_CAP_BYTES));
    expect(disk.get(CURRENT)).toContain('fresh');
    expect(disk.get(CURRENT)).not.toContain('x');
  });

  it('keeps going when the disk refuses the write', () => {
    broken.writes = true;
    log.error('lost');

    expect(() => {
      flushLog();
    }).not.toThrow();
    expect(disk.get(CURRENT)).toBe('');
  });
});

describe('readLogText', () => {
  it('reads the previous file then the current one, flushing first', () => {
    disk.set(PREVIOUS, 'before\n');
    folders.add('doc/logs');
    log.info('now');

    const text = readLogText();

    expect(text.startsWith('before\n')).toBe(true);
    expect(text).toContain('now');
  });
});
