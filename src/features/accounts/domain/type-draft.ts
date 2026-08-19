import type { IconName } from '@/components/icons/names';
import type { AccountGroup } from '@/lib/db/schema/account-types';

export interface AccountTypeDraft {
  id: string | null;
  name: string;
  group: AccountGroup;
  icon: IconName | null;
  spendable: boolean;
  used: number;
}
