import { z } from 'zod';

import type { EntryReply } from '@/features/ai/domain/entry';
import { safeName } from '@/features/transactions/domain/items';
import { nowIso } from '@/lib/time';

export const receiptSystem = (): string =>
  [
    'You read one photograph of a shop receipt and return JSON only.',
    'The shape is {"total": number, "currency": string, "items": [{"name": string, "amount": number}]}.',
    'The total is what the customer paid, as a positive number.',
    'The currency is the three-letter code the receipt is priced in.',
    'Each item is one line of the receipt, with the price paid for that line.',
    'Write an item name as it reads on the receipt, tidied to plain words.',
    'Leave an item out when its price is a discount or a subtotal.',
    'Return the JSON and nothing else.',
  ].join('\n');

const line = z.object({
  name: z.string().trim().min(1).max(60),
  amount: z.number().positive().optional(),
});

const shape = z.object({
  total: z.number().positive().optional(),
  currency: z
    .string()
    .trim()
    .regex(/^[A-Za-z]{3}$/u)
    .optional(),
  items: z.array(line).max(60).optional(),
});

export interface ReceiptItem {
  name: string;
  amount: number | null;
}

export interface Receipt {
  total: number | null;
  currency: string | null;
  items: ReceiptItem[];
}

const jsonIn = (said: string): unknown => {
  const start = said.indexOf('{');
  const end = said.lastIndexOf('}');

  if (start < 0 || end <= start) return null;

  try {
    return JSON.parse(said.slice(start, end + 1));
  } catch {
    return null;
  }
};

export const readReceipt = (said: string): Receipt | null => {
  const parsed = shape.safeParse(jsonIn(said));
  if (!parsed.success) return null;

  const items = (parsed.data.items ?? []).map((one) => ({
    name: one.name,
    amount: one.amount ?? null,
  }));

  const total = parsed.data.total ?? null;
  const currency = parsed.data.currency?.toUpperCase() ?? null;

  if (total === null && items.length === 0) return null;

  return { total, currency, items };
};

export const fromReceipt = (receipt: Receipt): EntryReply => ({
  type: 'expense',
  amount: receipt.total ?? 0,
  currency: receipt.currency ?? '',
  payee: receipt.items.map((one) => safeName(one.name)).join(', '),
  itemPrices: receipt.items.map((one) =>
    one.amount === null ? '' : String(one.amount),
  ),
  note: null,
  occurredAt: nowIso(),
  categoryId: null,
  accountId: null,
  counterAccountId: null,
  rate: null,
  received: null,
  parts: [],
});
