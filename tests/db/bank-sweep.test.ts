import { beforeEach, describe, expect, it } from 'bun:test';

import { eq } from 'drizzle-orm';

import * as schema from '@/lib/db/schema';
import { mockLedger, mockSecrets, mockSettingsMirror } from './helpers';

const { db } = mockLedger();
mockSettingsMirror();
const secrets = mockSecrets();

const { createConnection } = await import('@/lib/db/repositories/connections');
const { readCredentials, writeCredentials } =
  await import('@/features/banks/domain/credentials');
const { sweepConnections, LAST_SWEEP_KEY } =
  await import('@/features/banks/domain/sweep');
const { sweepOnOpen } = await import('@/features/banks/domain/open-sweep');
const { readSetting, writeSetting } =
  await import('@/lib/db/repositories/settings');
const { readChoice, setChoice, setVendorModel } =
  await import('@/features/ai/domain/choice');

const NOW = new Date('2026-03-10T12:00:00.000Z');

beforeEach(async () => {
  secrets.clear();
  await db.delete(schema.connections);
  await db.delete(schema.settings);
});

const connect = (providerId: string, institutionId: string) =>
  createConnection({ providerId, institutionId, label: institutionId });

describe('readCredentials', () => {
  it('reads the string fields a connection stored', async () => {
    await writeCredentials('c1', { token: 't', note: 'n' });
    secrets.set('connection.c2', JSON.stringify({ token: 't', count: 3 }));

    expect(await readCredentials('c1')).toEqual({
      kind: 'open',
      values: { token: 't', note: 'n' },
    });
    expect(await readCredentials('c2')).toEqual({
      kind: 'open',
      values: { token: 't' },
    });
  });

  it('reads junk, a list or a bare value as no fields', async () => {
    secrets.set('connection.a', 'not json');
    secrets.set('connection.b', '[1]');
    secrets.set('connection.c', 'null');

    for (const id of ['a', 'b', 'c']) {
      expect(await readCredentials(id)).toEqual({ kind: 'open', values: {} });
    }
  });

  it('falls back to the token shared by the provider', async () => {
    expect(await readCredentials('c9')).toEqual({ kind: 'empty' });
    expect(await readCredentials('c9', 'monobank')).toEqual({ kind: 'empty' });

    secrets.set('banking.monobank', 'shared');

    expect(await readCredentials('c9', 'monobank')).toEqual({
      kind: 'open',
      values: { token: 'shared' },
    });
  });
});

describe('sweepConnections', () => {
  it('syncs enabled connections with credentials and counts the failures', async () => {
    const ready = await connect('monobank', 'mono');
    const unknown = await connect('nobank', 'nowhere');
    await connect('monobank', 'no-credentials');
    const off = await connect('monobank', 'off');

    await writeCredentials(ready, { token: 't' });
    await writeCredentials(unknown, { token: 't' });
    await writeCredentials(off, { token: 't' });
    await db
      .update(schema.connections)
      .set({ enabled: false })
      .where(eq(schema.connections.id, off));

    expect(await sweepConnections(NOW, null, 'UAH')).toEqual({
      synced: 1,
      written: 0,
      failed: 1,
    });

    const [synced] = await db
      .select({ checked: schema.connections.lastCheckedAt })
      .from(schema.connections)
      .where(eq(schema.connections.id, ready));
    expect(synced?.checked).toBe(NOW.toISOString());
  });

  it('reports nothing when there is nothing to sweep', async () => {
    expect(await sweepConnections(NOW, null, 'UAH')).toEqual({
      synced: 0,
      written: 0,
      failed: 0,
    });
  });
});

describe('readChoice', () => {
  it('has no choice without a known vendor', async () => {
    expect(await readChoice()).toBeNull();

    await setChoice('nobody');
    expect(await readChoice()).toBeNull();
  });

  it('keeps any typed model and falls back to the first one', async () => {
    await setChoice('openai');
    await setVendorModel('openai', 'gpt-6-luna');
    expect(await readChoice()).toMatchObject({ model: 'gpt-6-luna' });

    await setChoice('gemini');
    const choice = await readChoice();
    expect(choice?.vendor.id).toBe('gemini');
    expect(choice?.model).toBe('gemini-3.5-flash-lite');
  });
});

describe('sweepOnOpen', () => {
  it('sweeps when due and marks the time', async () => {
    expect(await sweepOnOpen(NOW, null, 'UAH')).toEqual({
      synced: 0,
      written: 0,
      failed: 0,
    });
    expect(await readSetting(LAST_SWEEP_KEY)).toBe(NOW.toISOString());
  });

  it('holds off within five minutes of the last sweep', async () => {
    await writeSetting(
      LAST_SWEEP_KEY,
      new Date(NOW.getTime() - 60_000).toISOString(),
    );

    expect(await sweepOnOpen(NOW, null, 'UAH')).toBeNull();
  });

  it('shares one sweep between callers that overlap', async () => {
    const first = sweepConnections(NOW, null, 'UAH');
    const second = sweepConnections(NOW, null, 'UAH');

    expect(second).toBe(first);
    await first;
    expect(sweepConnections(NOW, null, 'UAH')).not.toBe(first);
  });
});
