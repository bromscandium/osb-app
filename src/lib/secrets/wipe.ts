import { KEY_SLOTS } from '@/features/settings/domain/api-keys';
import { dropSecret } from './store';

const LEGACY_VAULT = [
  'vault.salt',
  'vault.wrappedKey',
  'vault.cachedKey',
  'vault.expiresAt',
  'vault.days',
] as const;

export const wipeKeys = async (): Promise<void> => {
  await Promise.all([
    ...KEY_SLOTS.map((slot) => dropSecret(slot.id)),
    ...LEGACY_VAULT.map((key) => dropSecret(key)),
  ]);
};
