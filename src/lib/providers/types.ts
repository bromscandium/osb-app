import type { TranslationKey } from '@/lib/i18n/keys';
import type { Micros } from '@/lib/money';

export const capabilities = [
  'balances',
  'transactions',
  'webhook',
  'notifications',
] as const;

export type Capability = (typeof capabilities)[number];

export interface CredentialField {
  id: string;
  labelKey: TranslationKey;
  secret: boolean;
  multiline?: boolean;
}

export type Credentials = Readonly<Record<string, string>>;

export interface ExternalAccount {
  externalId: string;
  name: string;
  currency: string;
  balance: Micros | null;
}

export interface ExternalTx {
  externalId: string;
  accountExternalId: string;
  amount: Micros;
  currency: string;
  accountAmount?: Micros;
  occurredAt: string;
  description: string;
  merchant?: string;
  mcc?: number;
  comment?: string;
  pending?: boolean;
  balanceAfter?: Micros;
  raw: unknown;
}

export interface DateRange {
  from: string;
  to: string;
}

export type ProviderFailure =
  'credentials' | 'network' | 'rateLimited' | 'unsupported' | 'malformed';

export interface ProviderError {
  kind: ProviderFailure;
  detail?: string;
}

export type ProviderResult<T> =
  { ok: true; value: T } | { ok: false; error: ProviderError };

export const succeeded = <T>(value: T): ProviderResult<T> => ({
  ok: true,
  value,
});

export const failed = <T>(
  kind: ProviderFailure,
  detail?: string,
): ProviderResult<T> => ({ ok: false, error: { kind, detail } });

export interface AccountProvider {
  readonly id: string;
  readonly displayName: string;
  readonly capabilities: readonly Capability[];
  readonly fields: readonly CredentialField[];
  fetchAccounts(
    credentials: Credentials,
  ): Promise<ProviderResult<ExternalAccount[]>>;
  fetchTransactions(
    credentials: Credentials,
    account: string,
    range: DateRange,
  ): Promise<ProviderResult<ExternalTx[]>>;
}
