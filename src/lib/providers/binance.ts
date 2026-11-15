import { hmac } from '@noble/hashes/hmac.js';
import { sha256 } from '@noble/hashes/sha2.js';

import { microsFromRaw } from '@/lib/money';
import {
  failed,
  succeeded,
  type AccountProvider,
  type Credentials,
  type DateRange,
  type ExternalAccount,
  type ExternalTx,
  type ProviderFailure,
  type ProviderResult,
} from './types';

const BASE = 'https://api.binance.com';
export const BINANCE_ID = 'binance';
export const BINANCE_WINDOW_DAYS = 90;

const DAY_MS = 86_400_000;
const RECV_WINDOW = 20_000;
const MICRO_DIGITS = 6;

export const toHex = (bytes: Uint8Array): string => {
  let text = '';

  for (const byte of bytes) text += byte.toString(16).padStart(2, '0');

  return text;
};

export const sign = (query: string, secret: string): string =>
  toHex(
    hmac(
      sha256,
      new TextEncoder().encode(secret),
      new TextEncoder().encode(query),
    ),
  );

export const decimalMicros = (value: string): number | null => {
  const clean = value.trim();
  if (!/^-?\d+(\.\d+)?$/.test(clean)) return null;

  const negative = clean.startsWith('-');
  const [whole = '0', fraction = ''] = clean.replace('-', '').split('.');
  const padded = fraction.padEnd(MICRO_DIGITS, '0').slice(0, MICRO_DIGITS);
  const micros = Number(whole) * 10 ** MICRO_DIGITS + Number(padded || '0');

  return negative ? -micros : micros;
};

export interface BinanceBalanceRow {
  asset?: unknown;
  free?: unknown;
  locked?: unknown;
}

export interface BinanceTransferRow {
  id?: unknown;
  txId?: unknown;
  coin?: unknown;
  amount?: unknown;
  insertTime?: unknown;
  applyTime?: unknown;
  network?: unknown;
  address?: unknown;
}

const asString = (value: unknown): string | null =>
  typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;

export const readBalances = (payload: unknown): ExternalAccount[] => {
  const rows =
    typeof payload === 'object' && payload !== null && 'balances' in payload
      ? payload.balances
      : null;

  if (!Array.isArray(rows)) return [];

  return rows.flatMap((entry: BinanceBalanceRow): ExternalAccount[] => {
    const asset = asString(entry.asset);
    const free = decimalMicros(asString(entry.free) ?? '0');
    const locked = decimalMicros(asString(entry.locked) ?? '0');

    if (!asset || free === null || locked === null) return [];

    const total = free + locked;
    if (total === 0) return [];

    return [
      {
        externalId: asset,
        name: asset,
        currency: asset,
        balance: microsFromRaw(total),
      },
    ];
  });
};

const moment = (value: unknown): string | null => {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return new Date(value).toISOString();
  }

  const text = asString(value);
  if (!text) return null;

  const parsed = Date.parse(text.replace(' ', 'T') + 'Z');

  return Number.isFinite(parsed) ? new Date(parsed).toISOString() : null;
};

export const readTransfers = (
  payload: unknown,
  direction: 'in' | 'out',
): ExternalTx[] => {
  if (!Array.isArray(payload)) return [];

  return payload.flatMap((entry: BinanceTransferRow): ExternalTx[] => {
    const coin = asString(entry.coin);
    const amount = decimalMicros(asString(entry.amount) ?? '');
    const at = moment(entry.insertTime) ?? moment(entry.applyTime);
    const id = asString(entry.txId) ?? asString(entry.id);

    if (!coin || amount === null || !at || !id) return [];

    return [
      {
        externalId: `${direction}:${id}`,
        accountExternalId: coin,
        amount: microsFromRaw(direction === 'in' ? amount : -amount),
        currency: coin,
        occurredAt: at,
        description:
          direction === 'in' ? `Deposit ${coin}` : `Withdrawal ${coin}`,
        raw: entry,
      },
    ];
  });
};

const call = async (
  path: string,
  params: Readonly<Record<string, string>>,
  credentials: Credentials,
): Promise<ProviderResult<unknown>> => {
  const key = credentials.key?.trim();
  const secret = credentials.secret?.trim();

  if (!key || !secret) return failed('credentials');

  const query = new URLSearchParams({
    ...params,
    recvWindow: String(RECV_WINDOW),
    timestamp: String(Date.now()),
  }).toString();

  let response: Response;

  try {
    response = await fetch(
      `${BASE}${path}?${query}&signature=${sign(query, secret)}`,
      { headers: { 'X-MBX-APIKEY': key } },
    );
  } catch (error) {
    return failed(
      'network',
      error instanceof Error ? error.message : undefined,
    );
  }

  return parsed(response);
};

const STATUS_FAILURES: Readonly<Record<number, ProviderFailure>> = {
  401: 'credentials',
  418: 'rateLimited',
  429: 'rateLimited',
};

const parsed = async (response: Response): Promise<ProviderResult<unknown>> => {
  const known = STATUS_FAILURES[response.status];
  if (known) return failed(known);
  if (!response.ok) return failed('network', String(response.status));

  try {
    return succeeded(await response.json());
  } catch {
    return failed('malformed');
  }
};

export const transferWindows = (range: DateRange): DateRange[] => {
  const from = Date.parse(range.from);
  const to = Date.parse(range.to);

  if (!Number.isFinite(from) || !Number.isFinite(to) || to <= from) return [];

  const span = BINANCE_WINDOW_DAYS * DAY_MS;
  const windows: DateRange[] = [];

  for (let start = from; start < to; start += span) {
    windows.push({
      from: new Date(start).toISOString(),
      to: new Date(Math.min(start + span, to)).toISOString(),
    });
  }

  return windows;
};

export const binance: AccountProvider = {
  id: BINANCE_ID,
  displayName: 'Binance',
  fields: [
    { id: 'key', labelKey: 'connections.fieldKey', secret: false },
    { id: 'secret', labelKey: 'connections.fieldSecret', secret: true },
  ],

  fetchAccounts: async (
    credentials: Credentials,
  ): Promise<ProviderResult<ExternalAccount[]>> => {
    const result = await call(
      '/api/v3/account',
      { omitZeroBalances: 'true' },
      credentials,
    );

    return result.ok ? succeeded(readBalances(result.value)) : result;
  },

  fetchTransactions: async (
    credentials: Credentials,
    _account: string,
    range: DateRange,
  ): Promise<ProviderResult<ExternalTx[]>> => {
    const collected: ExternalTx[] = [];

    for (const window of transferWindows(range)) {
      const times = {
        startTime: String(Date.parse(window.from)),
        endTime: String(Date.parse(window.to)),
      };

      const deposits = await call(
        '/sapi/v1/capital/deposit/hisrec',
        times,
        credentials,
      );
      if (!deposits.ok) return deposits;

      const withdrawals = await call(
        '/sapi/v1/capital/withdraw/history',
        times,
        credentials,
      );
      if (!withdrawals.ok) return withdrawals;

      collected.push(
        ...readTransfers(deposits.value, 'in'),
        ...readTransfers(withdrawals.value, 'out'),
      );
    }

    return succeeded(collected);
  },
};
