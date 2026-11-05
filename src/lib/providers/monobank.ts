import { alphaCode } from './iso4217';
import type { Micros } from '@/lib/money';
import { fromMinorUnits } from './minor-units';
import {
  failed,
  succeeded,
  type AccountProvider,
  type Credentials,
  type DateRange,
  type ExternalAccount,
  type ExternalTx,
  type ProviderResult,
} from './types';

const BASE = 'https://api.monobank.ua';
export const MONOBANK_ID = 'monobank';
export const MONOBANK_WINDOW_DAYS = 31;

const SECOND_MS = 1000;
const DAY_MS = 86_400_000;

export interface MonobankAccountRow {
  id?: unknown;
  balance?: unknown;
  currencyCode?: unknown;
  maskedPan?: unknown;
  type?: unknown;
  iban?: unknown;
}

export interface MonobankStatementRow {
  id?: unknown;
  time?: unknown;
  description?: unknown;
  amount?: unknown;
  operationAmount?: unknown;
  currencyCode?: unknown;
  balance?: unknown;
  comment?: unknown;
  counterName?: unknown;
  mcc?: unknown;
  originalMcc?: unknown;
  hold?: unknown;
  commissionRate?: unknown;
}

const text = (value: unknown): string | null =>
  typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;

const number = (value: unknown): number | null =>
  typeof value === 'number' && Number.isFinite(value) ? value : null;

const accountName = (row: MonobankAccountRow, currency: string): string => {
  const pan = Array.isArray(row.maskedPan) ? text(row.maskedPan[0]) : null;
  const kind = text(row.type);

  return pan ?? text(row.iban) ?? (kind ? `${kind} ${currency}` : currency);
};

export const readAccounts = (payload: unknown): ExternalAccount[] => {
  const rows =
    typeof payload === 'object' && payload !== null && 'accounts' in payload
      ? payload.accounts
      : null;

  if (!Array.isArray(rows)) return [];

  return rows.flatMap((entry: MonobankAccountRow): ExternalAccount[] => {
    const id = text(entry.id);
    const code = number(entry.currencyCode);
    const currency = code === null ? null : alphaCode(code);

    if (!id || !currency) return [];

    const balance = number(entry.balance);

    return [
      {
        externalId: id,
        name: accountName(entry, currency),
        currency,
        balance: balance === null ? null : fromMinorUnits(balance, currency),
      },
    ];
  });
};

const currencyOf = (value: unknown): string | null => {
  const code = number(value);

  return code === null ? null : alphaCode(code);
};

const statedMcc = (entry: MonobankStatementRow): number | null => {
  const stated = number(entry.mcc);

  return stated === null || stated === 0 ? number(entry.originalMcc) : stated;
};

interface Charge {
  amount: Micros;
  currency: string;
  converted: boolean;
}

const chargeOf = (
  entry: MonobankStatementRow,
  accountAmount: number,
  commission: number,
  accountCurrency: string,
): Charge => {
  const operationCurrency = currencyOf(entry.currencyCode);
  const operationAmount = number(entry.operationAmount);

  if (
    operationCurrency === null ||
    operationAmount === null ||
    (commission !== 0 && operationCurrency === accountCurrency)
  ) {
    return {
      amount: fromMinorUnits(accountAmount, accountCurrency),
      currency: accountCurrency,
      converted: false,
    };
  }

  return {
    amount: fromMinorUnits(operationAmount, operationCurrency),
    currency: operationCurrency,
    converted: operationCurrency !== accountCurrency,
  };
};

const moneyExtras = (
  charge: Charge,
  accountAmount: number,
  commission: number,
  accountCurrency: string,
): Partial<ExternalTx> => ({
  ...(charge.converted
    ? { accountAmount: fromMinorUnits(accountAmount, accountCurrency) }
    : {}),
  ...(commission === 0
    ? {}
    : { fee: fromMinorUnits(commission, accountCurrency) }),
});

const detailExtras = (
  entry: MonobankStatementRow,
  merchant: string | null,
  comment: string | null,
  accountCurrency: string,
): Partial<ExternalTx> => {
  const mcc = statedMcc(entry);
  const balance = number(entry.balance);
  const pending = entry.hold === true;

  return {
    ...(merchant ? { merchant } : {}),
    ...(comment ? { comment } : {}),
    ...(mcc === null ? {} : { mcc }),
    ...(pending ? { pending } : {}),
    ...(balance === null
      ? {}
      : { balanceAfter: fromMinorUnits(balance, accountCurrency) }),
  };
};

const statementTx = (
  entry: MonobankStatementRow,
  id: string,
  seconds: number,
  charged: number,
  account: string,
  accountCurrency: string,
): ExternalTx => {
  const commission = Math.abs(number(entry.commissionRate) ?? 0);
  const accountAmount = charged + commission;
  const charge = chargeOf(entry, accountAmount, commission, accountCurrency);
  const merchant = text(entry.counterName) ?? text(entry.description);
  const comment = text(entry.comment);

  return {
    externalId: id,
    accountExternalId: account,
    amount: charge.amount,
    currency: charge.currency,
    ...moneyExtras(charge, accountAmount, commission, accountCurrency),
    occurredAt: new Date(seconds * SECOND_MS).toISOString(),
    description: text(entry.description) ?? merchant ?? comment ?? id,
    ...detailExtras(entry, merchant, comment, accountCurrency),
    raw: entry,
  };
};

export const readStatement = (
  payload: unknown,
  account: string,
  accountCurrency: string,
): ExternalTx[] => {
  if (!Array.isArray(payload)) return [];

  return payload.flatMap((entry: MonobankStatementRow): ExternalTx[] => {
    const id = text(entry.id);
    const seconds = number(entry.time);
    const charged = number(entry.amount);

    if (!id || seconds === null || charged === null) return [];

    return [statementTx(entry, id, seconds, charged, account, accountCurrency)];
  });
};

export const statementWindows = (range: DateRange): DateRange[] => {
  const from = Date.parse(range.from);
  const to = Date.parse(range.to);

  if (!Number.isFinite(from) || !Number.isFinite(to) || to <= from) return [];

  const span = MONOBANK_WINDOW_DAYS * DAY_MS;
  const windows: DateRange[] = [];

  for (let start = from; start < to; start += span) {
    windows.push({
      from: new Date(start).toISOString(),
      to: new Date(Math.min(start + span, to)).toISOString(),
    });
  }

  return windows;
};

const seconds = (iso: string): number =>
  Math.floor(Date.parse(iso) / SECOND_MS);

const described = async (response: Response): Promise<string | undefined> => {
  try {
    const body: unknown = await response.json();

    if (
      typeof body === 'object' &&
      body !== null &&
      'errorDescription' in body
    ) {
      return (
        text((body as { errorDescription?: unknown }).errorDescription) ??
        undefined
      );
    }
  } catch {
    return undefined;
  }

  return undefined;
};

const call = async (
  path: string,
  token: string,
): Promise<ProviderResult<unknown>> => {
  let response: Response;

  try {
    response = await fetch(`${BASE}${path}`, { headers: { 'X-Token': token } });
  } catch (error) {
    return failed(
      'network',
      error instanceof Error ? error.message : undefined,
    );
  }

  if (!response.ok) {
    const reason = await described(response);

    if (response.status === 401 || response.status === 403) {
      return failed('credentials', reason);
    }

    if (response.status === 429) return failed('rateLimited', reason);

    return failed('network', reason ?? String(response.status));
  }

  try {
    return succeeded(await response.json());
  } catch {
    return failed('malformed');
  }
};

export const monobank: AccountProvider = {
  id: MONOBANK_ID,
  displayName: 'Monobank',
  fields: [{ id: 'token', labelKey: 'connections.fieldToken', secret: true }],

  fetchAccounts: async (
    credentials: Credentials,
  ): Promise<ProviderResult<ExternalAccount[]>> => {
    const token = credentials.token?.trim();
    if (!token) return failed('credentials');

    const result = await call('/personal/client-info', token);

    return result.ok ? succeeded(readAccounts(result.value)) : result;
  },

  fetchTransactions: async (
    credentials: Credentials,
    account: string,
    range: DateRange,
  ): Promise<ProviderResult<ExternalTx[]>> => {
    const token = credentials.token?.trim();
    if (!token) return failed('credentials');

    const currency = credentials.currency?.trim() ?? 'UAH';
    const collected: ExternalTx[] = [];

    for (const window of statementWindows(range)) {
      const result = await call(
        `/personal/statement/${account}/${seconds(window.from)}/${seconds(window.to)}`,
        token,
      );

      if (!result.ok) return result;

      collected.push(...readStatement(result.value, account, currency));
    }

    return succeeded(collected);
  },
};
