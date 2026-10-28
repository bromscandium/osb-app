import type { TransactionType } from '@/lib/db';
import type { TransactionStatus } from '@/lib/db/schema/transactions';

export interface FormState {
  type: TransactionType;
  amount: string;
  currency: string;
  occurredAt: string;
  accountId: string | null;
  counterAccountId: string | null;
  categoryId: string | null;
  itemsLine: string;
  itemPrices: string[];
  note: string;
  counted: boolean;
  negative: boolean;
  rate: string;
  baseRate: string;
  received: string;
  fee: string;
  feeCurrency: string;
  status: TransactionStatus;
}
