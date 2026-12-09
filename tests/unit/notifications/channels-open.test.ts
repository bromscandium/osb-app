import { beforeEach, describe, expect, it, mock } from 'bun:test';

import type { ChannelSetup } from '@/lib/notify/local';
import { retiredChannelIds } from '@/features/notifications/domain/channels';

const platform = { OS: 'android' };
const made: { id: string; name: string; importance: number }[] = [];
const dropped: string[] = [];
const refuse = { set: false, drop: false };

void mock.module('react-native', () => ({ Platform: platform }));

void mock.module('expo-notifications', () => ({
  AndroidImportance: { HIGH: 4, DEFAULT: 3, LOW: 2 },
  setNotificationChannelAsync: (
    id: string,
    channel: { name: string; importance: number },
  ) => {
    if (refuse.set) return Promise.reject(new Error('refused'));
    made.push({ id, name: channel.name, importance: channel.importance });
    return Promise.resolve(null);
  },
  deleteNotificationChannelAsync: (id: string) => {
    if (refuse.drop) return Promise.reject(new Error('missing'));
    dropped.push(id);
    return Promise.resolve();
  },
}));

const { openChannels } = await import('@/lib/notify/local');

const setups = [
  {
    id: 'budget_near_tuned',
    name: 'Budget nearly spent',
    description: 'r',
    loudness: 'high',
    sound: 'budget_near.wav',
  },
  { id: 'sync', name: 'Banks', description: 'b', loudness: 'low', sound: null },
] satisfies ChannelSetup[];

beforeEach(() => {
  platform.OS = 'android';
  made.length = 0;
  dropped.length = 0;
  refuse.set = false;
  refuse.drop = false;
});

describe('openChannels', () => {
  it('opens each channel at its loudness and drops the old one', async () => {
    expect(await openChannels(setups)).toBe(true);

    expect(made).toEqual([
      { id: 'budget_near_tuned', name: 'Budget nearly spent', importance: 4 },
      { id: 'sync', name: 'Banks', importance: 2 },
    ]);
    expect(dropped).toEqual([...retiredChannelIds]);
  });

  it('reopens the remembered channels when given none', async () => {
    await openChannels(setups);
    made.length = 0;

    await openChannels([]);

    expect(made.map((channel) => channel.id)).toEqual([
      'budget_near_tuned',
      'sync',
    ]);
  });

  it('reports a channel the system refuses', async () => {
    refuse.set = true;

    expect(await openChannels(setups)).toBe(false);
    expect(dropped).toEqual([]);
  });

  it('shrugs off an old channel that is already gone', async () => {
    refuse.drop = true;

    expect(await openChannels(setups)).toBe(true);
  });

  it('has nothing to open off Android', async () => {
    platform.OS = 'ios';

    expect(await openChannels(setups)).toBe(true);
    expect(made).toEqual([]);
  });
});
