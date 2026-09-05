import { readSecret, warnAt, writeSecret } from '@/lib/secrets';
import { cancelNotice, scheduleNotice } from '@/lib/notify/local';
import { channelFor } from '@/features/notifications/domain/channels';

const HELD = 'vault.reminderId';

export const cancelReminder = async (): Promise<void> => {
  const held = await readSecret(HELD);
  if (!held) return;

  await cancelNotice(held);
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

  const id = await scheduleNotice(
    { title, body },
    new Date(at),
    channelFor('vaultExpiry'),
  );
  if (!id) return false;

  await writeSecret(HELD, id);

  return true;
};
