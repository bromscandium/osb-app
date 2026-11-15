import { describe, expect, it } from 'bun:test';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import {
  channelFor,
  channelList,
  retiredChannelIds,
  soundFor,
} from '@/features/notifications/domain/channels';
import { noticeKinds } from '@/features/notifications/domain/kinds';

const root = join(import.meta.dir, '..', '..', '..');

const pluginSounds = (): string[] => {
  const app = JSON.parse(readFileSync(join(root, 'app.json'), 'utf8')) as {
    expo: { plugins: unknown[] };
  };
  const entry = app.expo.plugins.find(
    (one) => Array.isArray(one) && one[0] === 'expo-notifications',
  ) as [string, { sounds?: string[] }] | undefined;
  return entry?.[1].sounds ?? [];
};

describe('notification channels', () => {
  it('give every kind a channel of its own', () => {
    const ids = noticeKinds.map(channelFor);
    expect(new Set(ids).size).toBe(noticeKinds.length);
  });

  it('give every kind its own sound, shipped with the app', () => {
    const sounds = noticeKinds.map((kind) => soundFor(channelFor(kind)));
    expect(new Set(sounds).size).toBe(noticeKinds.length);

    for (const sound of sounds) {
      expect(sound).not.toBeNull();
      expect(existsSync(join(root, 'sounds', sound ?? ''))).toBe(true);
      expect(pluginSounds()).toContain(`./sounds/${sound ?? ''}`);
    }
  });

  it('never reuse an id that was retired', () => {
    for (const entry of channelList) {
      expect(retiredChannelIds as readonly string[]).not.toContain(entry.id);
    }
  });
});
