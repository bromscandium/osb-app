import type { AccountGroup } from '@/lib/db/schema/account-types';

const PARKED =
  /invest|broker|crypto|bitcoin|coin|stock|fund|deposit|saving|pension|заощад|депозит|інвест|крипт|акці/i;

export const spendableType = (
  name: string | null,
  group: AccountGroup | null,
): boolean => group === 'asset' && !PARKED.test(name ?? '');
