import type { Micros } from '@/lib/money';

export const providerCapabilities = [
  'balances',
  'transactions',
  'webhook',
  'notifications',
] as const;

export type ProviderCapability = (typeof providerCapabilities)[number];

export interface DateRange {
  from: string;
  to: string;
}

export interface ProviderConnection {
  id: string;
  providerId: string;
  label: string;
}

export interface ExternalAccount {
  externalId: string;
  name: string;
  currency: string;
  balance: Micros;
  creditLimit?: Micros;
  kind?: string;
}

export interface ExternalTx {
  externalId: string;
  accountExternalId: string;
  amount: Micros;
  currency: string;
  occurredAt: string;
  description: string;
  merchant?: string;
  balanceAfter?: Micros;
  raw: unknown;
}

export interface AccountProvider {
  readonly id: string;
  readonly displayName: string;
  readonly capabilities: readonly ProviderCapability[];

  connect(config: unknown): Promise<ProviderConnection>;
  disconnect(connection: ProviderConnection): Promise<void>;
  fetchAccounts(connection: ProviderConnection): Promise<ExternalAccount[]>;
  fetchTransactions(
    connection: ProviderConnection,
    range: DateRange,
  ): Promise<ExternalTx[]>;
}

export const supports = (
  provider: AccountProvider,
  capability: ProviderCapability,
): boolean => provider.capabilities.includes(capability);
