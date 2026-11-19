import { OWN_SOURCE_SLOTS } from '@/features/rates/domain/rate-source';
import { KEY_SLOTS } from '@/features/settings/domain/api-keys';
import { aiVendors } from '@/lib/ai/registry';
import { dropSecret } from './store';

const LEGACY_VAULT = [
  'vault.salt',
  'vault.wrappedKey',
  'vault.cachedKey',
  'vault.expiresAt',
  'vault.days',
] as const;

const bankSlots = async (): Promise<string[]> => {
  try {
    const { connectionListQuery } =
      await import('@/lib/db/repositories/connections');
    const rows = await connectionListQuery();

    return rows.flatMap((row) => [
      `connection.${row.id}`,
      `banking.${row.providerId}`,
    ]);
  } catch {
    return [];
  }
};

export const wipeKeys = async (): Promise<void> => {
  const banks = await bankSlots();

  await Promise.all([
    ...banks.map((slot) => dropSecret(slot)),
    ...KEY_SLOTS.map((slot) => dropSecret(slot.id)),
    ...aiVendors.map((vendor) => dropSecret(vendor.keySlot)),
    ...Object.values(OWN_SOURCE_SLOTS).map((slot) => dropSecret(slot)),
    ...LEGACY_VAULT.map((key) => dropSecret(key)),
  ]);
};
