import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';

import {
  nextOccurrence,
  type NoticeTiming,
} from '@/features/notifications/domain/schedule';
import type { NoticeChannelId } from '@/features/notifications/domain/channels';

const OLD_CHANNEL = 'osb';

let asked: boolean | null = null;

export interface ChannelSetup {
  id: NoticeChannelId;
  name: string;
  description: string;
  loudness: 'high' | 'default' | 'low';
}

const IMPORTANCE = {
  high: AndroidImportance.HIGH,
  default: AndroidImportance.DEFAULT,
  low: AndroidImportance.LOW,
} as const;

let wanted: readonly ChannelSetup[] = [];

export const openChannels = async (
  setups: readonly ChannelSetup[],
): Promise<boolean> => {
  if (setups.length > 0) wanted = setups;
  if (Platform.OS !== 'android') return true;

  for (const setup of wanted) {
    try {
      await Notifications.setNotificationChannelAsync(setup.id, {
        name: setup.name,
        description: setup.description,
        importance: IMPORTANCE[setup.loudness],
      });
    } catch {
      return false;
    }
  }

  await Notifications.deleteNotificationChannelAsync(OLD_CHANNEL).catch(
    () => undefined,
  );

  return true;
};

export const allowed = async (): Promise<boolean> => {
  if (asked !== null) return asked;

  const { granted } = await Notifications.requestPermissionsAsync();
  asked = granted;

  if (granted) await openChannels([]);

  return granted;
};

export interface Notice {
  title: string;
  body: string;
}

export const presentNotice = async (
  notice: Notice,
  channelId: NoticeChannelId,
): Promise<boolean> => {
  if (!(await allowed())) return false;

  await Notifications.scheduleNotificationAsync({
    content: { title: notice.title, body: notice.body },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 1,
      channelId,
    },
  });

  return true;
};

export const scheduleNotice = async (
  notice: Notice,
  when: Date,
  channelId: NoticeChannelId,
): Promise<string | null> => {
  if (when.getTime() <= Date.now()) return null;
  if (!(await allowed())) return null;

  return Notifications.scheduleNotificationAsync({
    content: { title: notice.title, body: notice.body },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: when,
      channelId,
    },
  });
};

export const cancelNotice = (id: string): Promise<void> =>
  Notifications.cancelScheduledNotificationAsync(id).catch(() => undefined);

export const cancelTitled = async (
  titles: readonly string[],
): Promise<void> => {
  const planned = await Notifications.getAllScheduledNotificationsAsync().catch(
    () => [],
  );

  await Promise.all(
    planned
      .filter((one) => titles.includes(one.content.title ?? ''))
      .map((one) => cancelNotice(one.identifier)),
  );
};

export const scheduleEvery = async (
  notice: Notice,
  timing: NoticeTiming,
  channelId: NoticeChannelId,
  identifier?: string,
): Promise<string | null> => {
  if (!(await allowed())) return null;

  if (timing.days <= 1) {
    return Notifications.scheduleNotificationAsync({
      identifier,
      content: { title: notice.title, body: notice.body },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour: timing.hour,
        minute: timing.minute,
        channelId,
      },
    });
  }

  return Notifications.scheduleNotificationAsync({
    identifier,
    content: { title: notice.title, body: notice.body },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: nextOccurrence(new Date(), timing),
      channelId,
    },
  });
};
