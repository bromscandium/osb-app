import type { IconName } from '@/components/icons/names';
import type { TransactionStatus } from '@/lib/db/schema/transactions';
import type { TranslationKey } from '@/lib/i18n/keys';

export type StatusTone = 'income' | 'mutedForeground' | 'destructive';

export interface StatusMark {
  status: TransactionStatus;
  labelKey: TranslationKey;
  icon: IconName;
  tone: StatusTone;
}

export const STATUS_MARKS: readonly StatusMark[] = [
  {
    status: 'cancelled',
    labelKey: 'transactions.statuses.cancelled',
    icon: 'X',
    tone: 'destructive',
  },
  {
    status: 'draft',
    labelKey: 'transactions.statuses.draft',
    icon: 'FileText',
    tone: 'mutedForeground',
  },
  {
    status: 'accepted',
    labelKey: 'transactions.statuses.accepted',
    icon: 'Check',
    tone: 'income',
  },
];
