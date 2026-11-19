import type { TranslationKey } from '@/lib/i18n/keys';

import { fromMicros } from '@/lib/money';
import { baseAmount } from '@/lib/money/base-amount';

import { haystack, type Ledger, type ToolSettings } from './tool-answers';
import type { ToolCall, ToolName } from './tools';

export type ChangeTone = 'expense' | 'income' | 'transfer';

export interface ProposalChange {
  label: TranslationKey;
  before: string | null;
  after: string;
  tone?: ChangeTone;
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

type Built = Pick<Proposal, 'title' | 'changes' | 'targets'>;

type Builder = (
  call: ToolCall,
  ledger: Ledger,
  settings: ToolSettings,
) => Built | null;

const money = (value: number, currency: string): string =>
  `${Math.abs(value).toFixed(2)} ${currency}`;

const sameName = (left: string, right: string): boolean =>
  left.toLocaleLowerCase() === right.toLocaleLowerCase();

const budgetChange: Builder = (call, ledger, settings) => {
  const { category, amount } = call;
  if (!category || amount === null) return null;

  const held = ledger.budgets.find((row) => sameName(row.name, category));

  return {
    title: category,
    changes: [
      {
        label: 'budgets.limit',
        before: held ? money(held.limit, settings.baseCurrency) : null,
        after: money(amount, settings.baseCurrency),
        tone: 'expense',
      },
    ],
  };
};

const recategorised: Builder = (call, ledger) => {
  const { text, category } = call;
  if (!text || !category) return null;

  const wanted = text.toLocaleLowerCase();
  const touched = ledger.rows.filter((row) => haystack(row).includes(wanted));
  if (touched.length === 0) return null;

  return {
    title: text,
    targets: touched.map((row) => row.id),
    changes: [
      {
        label: 'ai.changes.transactions',
        before: null,
        after: String(touched.length),
      },
      { label: 'budgets.category', before: null, after: category },
    ],
  };
};

const posted: Builder = (call, ledger, settings) => {
  const wanted = (call.text ?? '').toLocaleLowerCase();
  const chosen = ledger.drafts.filter(
    (row) => !wanted || haystack(row).includes(wanted),
  );
  if (chosen.length === 0) return null;

  const total = chosen.reduce(
    (sum, row) => sum + fromMicros(baseAmount(row, settings.baseCurrency)),
    0,
  );

  return {
    title: call.text ?? '',
    targets: chosen.map((row) => row.id),
    changes: [
      {
        label: 'ai.changes.transactions',
        before: null,
        after: String(chosen.length),
      },
      {
        label: 'budgets.amount',
        before: null,
        after: money(total, settings.baseCurrency),
        tone: total >= 0 ? 'income' : 'expense',
      },
    ],
  };
};

const BUILDERS: Partial<Record<ToolName, Builder>> = {
  postDrafts: posted,
  setBudget: budgetChange,
  categorise: recategorised,
};

export const proposes = (tool: ToolName): boolean => tool in BUILDERS;

export const proposalFor = (
  call: ToolCall,
  ledger: Ledger,
  settings: ToolSettings,
  id: string,
): Proposal | null => {
  const built = BUILDERS[call.tool]?.(call, ledger, settings) ?? null;

  return built ? { ...built, id, tool: call.tool, call, state: 'open' } : null;
};

export const proposedText = (proposal: Proposal | null): string =>
  proposal
    ? 'The change is shown to the person as a card with Apply and Cancel. Tell them briefly what it will do; do not say it is done.'
    : 'The change could not be prepared: a name or an amount is missing.';

export const settledAs = (
  proposals: readonly Proposal[],
  id: string,
  state: ProposalState,
): readonly Proposal[] =>
  proposals.map((proposal) =>
    proposal.id === id ? { ...proposal, state } : proposal,
  );
