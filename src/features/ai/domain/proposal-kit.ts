import type { TranslationKey } from '@/lib/i18n/keys';

import type { Ledger, ToolSettings } from './tool-answers';
import type { ToolCall, ToolName } from './tools';

export type ChangeTone = 'expense' | 'income' | 'transfer';

export interface ProposalChange {
  label: TranslationKey;
  before: string | null;
  after: string;
  tone?: ChangeTone;
  keys?: boolean;
}

export type ProposalState = 'open' | 'applied' | 'cancelled' | 'failed';

export interface Proposal {
  id: string;
  tool: ToolName;
  call: ToolCall;
  title: string;
  changes: readonly ProposalChange[];
  targets?: readonly string[];
  state: ProposalState;
}

export type Built = Pick<Proposal, 'title' | 'changes' | 'targets'>;

export type Builder = (
  call: ToolCall,
  ledger: Ledger,
  settings: ToolSettings,
) => Built | null;

export const money = (value: number, currency: string): string =>
  `${Math.abs(value).toFixed(2)} ${currency}`;

export const sameName = (left: string, right: string): boolean =>
  left.toLocaleLowerCase() === right.toLocaleLowerCase();

export const argText = (call: ToolCall, key: string): string | null => {
  const value = call.args[key];

  return typeof value === 'string' && value.trim() ? value.trim() : null;
};

export const argNumber = (call: ToolCall, key: string): number | null => {
  const value = call.args[key];

  return typeof value === 'number' && Number.isFinite(value) ? value : null;
};

export const argOneOf = <T extends string>(
  call: ToolCall,
  key: string,
  allowed: readonly T[],
): T | null => {
  const value = argText(call, key);

  return value && (allowed as readonly string[]).includes(value)
    ? (value as T)
    : null;
};

export const changed = (
  label: TranslationKey,
  before: string | null,
  after: string | null,
  extra: Pick<ProposalChange, 'tone' | 'keys'> = {},
): ProposalChange[] =>
  after === null || after === before
    ? []
    : [{ label, before, after, ...extra }];
