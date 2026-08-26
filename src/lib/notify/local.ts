import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

const CHANNEL = 'osb';

let asked: boolean | null = null;

const channel = async (): Promise<void> => {
  if (Platform.OS !== 'android') return;

  await Notifications.setNotificationChannelAsync(CHANNEL, {
    name: CHANNEL,
    importance: Notifications.AndroidImportance.DEFAULT,
  });
};

export const allowed = async (): Promise<boolean> => {
  if (asked !== null) return asked;

  const { granted } = await Notifications.requestPermissionsAsync();
  asked = granted;

  if (granted) await channel();

  return granted;
};

export interface Notice {
  title: string;
  body: string;
}

export const presentNotice = async (notice: Notice): Promise<boolean> => {
  if (!(await allowed())) return false;

  await Notifications.scheduleNotificationAsync({
    content: { title: notice.title, body: notice.body },
    trigger: null,
  });

  return true;
};

export const scheduleNotice = async (
  notice: Notice,
  when: Date,
): Promise<string | null> => {
  if (when.getTime() <= Date.now()) return null;
  if (!(await allowed())) return null;

  return Notifications.scheduleNotificationAsync({
    content: { title: notice.title, body: notice.body },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: when,
      channelId: CHANNEL,
    },
  });
};

export const cancelNotice = (id: string): Promise<void> =>
  Notifications.cancelScheduledNotificationAsync(id).catch(() => undefined);

export const scheduleDaily = async (
  notice: Notice,
  hour: number,
): Promise<string | null> => {
  if (!(await allowed())) return null;

  return Notifications.scheduleNotificationAsync({
    content: { title: notice.title, body: notice.body },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour,
      minute: 0,
      channelId: CHANNEL,
    },
  });
};
