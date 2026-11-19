import { beforeEach, describe, expect, it, mock } from 'bun:test';
import { zipSync } from 'fflate';

import * as schema from '@/lib/db/schema';
import { toMicros } from '@/lib/money';
import { sealWithPassword } from '@/lib/secrets/sealed';
import {
  disk,
  fakeFileSystem,
  FakeDirectory,
  FakeFile,
  folders,
  wipeDisk,
} from '../unit/data/fake-files';
import { createTestDb, seedMinimal, mockSettingsMirror } from './helpers';

const { db } = createTestDb();
const snapshot = { fails: false };

void mock.module('@/lib/db/client', () => ({
  db,
  inOneCommit: <T>(work: () => Promise<T>) => work(),
  snapshotLedger: (uri: string) => {
    if (snapshot.fails) return Promise.reject(new Error('locked'));
    disk.set(uri, new TextEncoder().encode('SQLite ledger'));
    return Promise.resolve();
  },
}));

mockSettingsMirror();

void mock.module('@modules/osb-notices', () => ({
  appIcon: () => Promise.resolve(null),
  launchableApps: () => Promise.resolve([]),
}));

void mock.module('expo-file-system', fakeFileSystem);
void mock.module('expo-image-picker', () => ({}));

const saf = {
  granted: true,
  refuse: false,
  made: [] as string[],
};

void mock.module('expo-file-system/legacy', () => ({
  StorageAccessFramework: {
    requestDirectoryPermissionsAsync: () =>
      Promise.resolve(
        saf.granted
          ? { granted: true, directoryUri: 'content://tree/primary%3AOSB' }
          : { granted: false },
      ),
    createFileAsync: (directory: string, name: string) => {
      if (saf.refuse) return Promise.reject(new Error('no room'));
      const uri = `${directory}/${name}`;
      saf.made.push(name);
      return Promise.resolve(uri);
    },
  },
}));

const sharing = { available: true, shared: [] as string[] };

void mock.module('expo-sharing', () => ({
  isAvailableAsync: () => Promise.resolve(sharing.available),
  shareAsync: (uri: string) => {
    sharing.shared.push(uri);
    return Promise.resolve();
  },
}));

const { createBackup, ledgerOf, restorePhotos } =
  await import('@/features/data/domain/backups');
const { openPicked, unpackPhotos } =
  await import('@/features/data/domain/restore-file');
const { deliver } = await import('@/features/data/domain/destination');
const { exportCsv } = await import('@/features/data/domain/exporter');

const PASSWORD = 'correct horse';
const FAST = { N: 2 ** 4, r: 8, p: 1 };

const photoZip = (): Uint8Array =>
  zipSync({
    'pics/a.jpg': new Uint8Array([1, 2]),
    'notes.txt': new Uint8Array([3]),
  });

const sealed = (bytes: Uint8Array): Uint8Array =>
  new TextEncoder().encode(sealWithPassword(bytes, PASSWORD, FAST));

const fileAt = (uri: string, bytes: Uint8Array): FakeFile => {
  disk.set(uri, bytes);
  return new FakeFile(uri);
};

const photosHeld = (): string[] =>
  [...disk.keys()].filter((uri) => uri.startsWith('doc/attachments/'));

beforeEach(async () => {
  wipeDisk();
  snapshot.fails = false;
  saf.granted = true;
  saf.refuse = false;
  saf.made = [];
  sharing.available = true;
  sharing.shared = [];
  await db.delete(schema.settings);
});

describe('createBackup', () => {
  it('writes the ledger alone when there are no photos', async () => {
    const entry = await createBackup();

    expect(entry.files).toBe(1);
    expect(entry.sealed).toBe(false);
    expect(await ledgerOf(entry, null)).not.toBeNull();
    expect([...disk.keys()].some((uri) => uri.startsWith('cache/'))).toBe(
      false,
    );
  });

  it('seals the ledger and photos and mirrors them into the chosen folder', async () => {
    fileAt('doc/attachments/a.jpg', new Uint8Array([9]));
    fileAt('doc/attachments/readme.txt', new Uint8Array([8]));
    folders.add('doc/attachments');
    await deliver(new FakeFile('cache/x') as never, 'text/csv', 'folder').catch(
      () => undefined,
    );
    saf.made = [];

    const entry = await createBackup(PASSWORD);

    expect(entry.sealed).toBe(true);
    expect(entry.files).toBe(2);
    expect(saf.made.sort()).toEqual([
      `${entry.name}-ledger.osb.enc`,
      `${entry.name}-photos.zip.enc`,
    ]);

    const ledger = await ledgerOf(entry, PASSWORD);
    expect(ledger?.textSync()).toBe('SQLite ledger');

    disk.delete('doc/attachments/a.jpg');
    await restorePhotos(entry, PASSWORD);
    expect(photosHeld()).toContain('doc/attachments/a.jpg');
  });

  it('removes a half-written backup when the snapshot fails', async () => {
    snapshot.fails = true;

    const failure = await createBackup().catch((error: unknown) => error);
    expect(failure).toBeInstanceOf(Error);

    expect(
      [...folders].filter((uri) => uri.startsWith('doc/backups/')),
    ).toEqual([]);
  });
});

describe('ledgerOf and restorePhotos', () => {
  const entryOf = (isSealed: boolean) => {
    folders.add('doc/b');
    return {
      name: 'b',
      takenAt: '',
      size: 0,
      files: 1,
      sealed: isSealed,
      folder: new FakeDirectory('doc/b'),
    };
  };

  it('finds nothing in an empty plain backup', async () => {
    const entry = entryOf(false);

    expect(await ledgerOf(entry as never, null)).toBeNull();
    await restorePhotos(entry as never, null);
    expect(photosHeld()).toEqual([]);
  });

  it('restores plain photos', async () => {
    const entry = entryOf(false);
    fileAt('doc/b/photos.zip', photoZip());

    await restorePhotos(entry as never, null);

    expect(photosHeld()).toEqual(['doc/attachments/a.jpg']);
  });

  it('opens nothing sealed without the right password or file', async () => {
    const entry = entryOf(true);

    expect(await ledgerOf(entry as never, PASSWORD)).toBeNull();
    await restorePhotos(entry as never, PASSWORD);

    fileAt('doc/b/ledger.osb.enc', sealed(new Uint8Array([1])));
    fileAt('doc/b/photos.zip.enc', sealed(photoZip()));

    expect(await ledgerOf(entry as never, null)).toBeNull();
    expect(await ledgerOf(entry as never, 'wrong password')).toBeNull();
    await restorePhotos(entry as never, null);
    await restorePhotos(entry as never, 'wrong password');
    expect(photosHeld()).toEqual([]);
  });

  it('replaces a previously opened ledger', async () => {
    const entry = entryOf(true);
    fileAt('cache/osb-opened-ledger.osb', new Uint8Array([0]));
    fileAt('doc/b/ledger.osb.enc', sealed(new Uint8Array([7, 7])));

    const opened = await ledgerOf(entry as never, PASSWORD);

    expect([...(disk.get(opened?.uri ?? '') ?? [])]).toEqual([7, 7]);
  });
});

describe('openPicked and unpackPhotos', () => {
  it('reads a plain zip as photos and anything else as a ledger', async () => {
    const zip = fileAt('cache/p.zip', photoZip());
    const ledger = fileAt('cache/l.osb', new Uint8Array([1, 2, 3, 4, 5]));

    expect((await openPicked(zip as never, null)).kind).toBe('photos');
    expect(await openPicked(ledger as never, null)).toEqual({
      kind: 'ledger',
      file: ledger as never,
    });
  });

  it('refuses a sealed file without the right password', async () => {
    const locked = fileAt('cache/l.osb.enc', sealed(new Uint8Array([1])));

    expect((await openPicked(locked as never, null)).kind).toBe(
      'wrongPassword',
    );
    expect((await openPicked(locked as never, 'nope nope')).kind).toBe(
      'wrongPassword',
    );
  });

  it('opens a sealed ledger or photo archive', async () => {
    fileAt('cache/osb-opened-ledger.osb', new Uint8Array([0]));
    const ledger = fileAt('cache/l.osb.enc', sealed(new Uint8Array([4, 2])));
    const photos = fileAt('cache/p.zip.enc', sealed(photoZip()));

    const opened = await openPicked(ledger as never, PASSWORD);
    expect(opened.kind).toBe('ledger');
    expect([...(disk.get('cache/osb-opened-ledger.osb') ?? [])]).toEqual([
      4, 2,
    ]);
    expect((await openPicked(photos as never, PASSWORD)).kind).toBe('photos');
  });

  it('unpacks only photos, replacing ones already there', async () => {
    fileAt('doc/attachments/a.jpg', new Uint8Array([0]));

    expect(await unpackPhotos(photoZip())).toBe(1);
    expect([...(disk.get('doc/attachments/a.jpg') ?? [])]).toEqual([1, 2]);
  });
});

describe('deliver', () => {
  const file = () => fileAt('cache/osb-out.csv', new Uint8Array([1]));

  it('chooses a folder once, then saves there', async () => {
    expect(await deliver(file() as never, 'text/csv', 'folder')).toEqual({
      kind: 'saved',
      where: 'OSB',
    });
    expect(await deliver(file() as never, 'text/csv', 'folder')).toEqual({
      kind: 'saved',
      where: 'OSB',
    });
    expect(saf.made).toEqual(['osb-out.csv', 'osb-out.csv']);
  });

  it('is cancelled when no folder is granted', async () => {
    saf.granted = false;

    expect(await deliver(file() as never, 'text/csv', 'folder')).toEqual({
      kind: 'cancelled',
    });
  });

  it('reports a folder that refuses the file', async () => {
    saf.refuse = true;

    expect(await deliver(file() as never, 'text/csv', 'folder')).toEqual({
      kind: 'refused',
      why: 'no room',
    });

    saf.refuse = false;
    await deliver(file() as never, 'text/csv', 'folder');
    saf.refuse = true;

    expect(await deliver(file() as never, 'text/csv', 'folder')).toEqual({
      kind: 'refused',
      why: 'no room',
    });
  });

  it('shares when sharing is available', async () => {
    expect(await deliver(file() as never, 'text/csv', 'share')).toEqual({
      kind: 'shared',
    });
    expect(sharing.shared).toEqual(['cache/osb-out.csv']);

    sharing.available = false;
    expect(await deliver(file() as never, 'text/csv', 'share')).toEqual({
      kind: 'cancelled',
    });
  });
});

describe('exportCsv', () => {
  it('writes one line per transaction, blank where nothing is linked', async () => {
    const { accountId } = await seedMinimal(db);
    const category = crypto.randomUUID();
    const item = crypto.randomUUID();
    const bought = crypto.randomUUID();

    await db
      .insert(schema.categories)
      .values({ id: category, name: 'Food', kind: 'expense' });
    await db.insert(schema.items).values({ id: item, name: 'Bread' });
    await db.insert(schema.transactions).values([
      {
        id: bought,
        type: 'expense',
        amount: toMicros(-12.5),
        currency: 'UAH',
        accountAmount: toMicros(-12.5),
        occurredAt: '2026-01-01T10:00:00.000Z',
        accountId,
        categoryId: category,
        note: 'lunch',
        fee: toMicros(1),
        feeCurrency: 'UAH',
      },
      {
        id: crypto.randomUUID(),
        type: 'income',
        amount: toMicros(100),
        currency: 'UAH',
        accountAmount: toMicros(100),
        occurredAt: '2026-01-02T10:00:00.000Z',
        accountId,
      },
    ]);
    await db
      .insert(schema.transactionItems)
      .values({ id: crypto.randomUUID(), transactionId: bought, itemId: item });

    expect(await exportCsv('share')).toEqual({ kind: 'shared' });

    const written = new FakeFile(sharing.shared[0] ?? '').textSync();
    const lines = written.trim().split('\n');

    expect(lines).toHaveLength(3);
    expect(lines[1]).toContain('Test account');
    expect(lines[1]).toContain('Food');
    expect(lines[1]).toContain('Bread');
    expect(lines[1]).toContain('lunch');
    expect(lines[1]).toContain('-12.50');
    expect(lines[2]).toContain('100.00');
    expect(lines[2]).not.toContain('Food');
  });
});
