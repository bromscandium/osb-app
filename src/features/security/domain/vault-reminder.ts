import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { readSecret, warnAt, writeSecret } from '@/lib/secrets';

const CHANNEL = 'vault';
const HELD = 'vault.reminderId';

const channel = async (): Promise<void> => {
  if (Platform.OS !== 'android') return;

  await Notifications.setNotificationChannelAsync(CHANNEL, {
    name: CHANNEL,
    importance: Notifications.AndroidImportance.DEFAULT,
  });
};

export const cancelReminder = async (): Promise<void> => {
  const held = await readSecret(HELD);
  if (!held) return;

  await Notifications.cancelScheduledNotificationAsync(held).catch(
    () => undefined,
  );
  await writeSecret(HELD, '');
};

export const scheduleReminder = async (
  expiresAt: string | null,
  title: string,
  body: string,
): Promise<boolean> => {
  await cancelReminder();

  const at = warnAt(expiresAt);
  if (!at) return false;

  const when = new Date(at);
  if (when.getTime() <= Date.now()) return false;

  const { granted } = await Notifications.requestPermissionsAsync();
  if (!granted) return false;

  await channel();

  const id = await Notifications.scheduleNotificationAsync({
    content: { title, body },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: when,
      channelId: CHANNEL,
    },
  });

  await writeSecret(HELD, id);

  return true;
};
