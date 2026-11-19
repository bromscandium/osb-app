import { posted, budgetChange, recategorised } from './propose-ledger';
import { editedCategory, editedTag, renamedAccount } from './propose-labels';
import { editedSchedule, newSchedule } from './propose-recurring';
import { edited } from './propose-edit';
import { restyled } from './propose-look';
import { noted, split } from './propose-split';
import { transferred } from './propose-transfer';
import type { Builder, Proposal, ProposalState } from './proposal-kit';
import type { Ledger, ToolSettings } from './tool-answers';
import type { ToolCall, ToolName } from './tools';

export type {
  ChangeTone,
  Proposal,
  ProposalChange,
  ProposalState,
} from './proposal-kit';

const BUILDERS: Partial<Record<ToolName, Builder>> = {
  postDrafts: posted,
  setBudget: budgetChange,
  categorise: recategorised,
  newRecurring: newSchedule,
  editRecurring: editedSchedule,
  editAccount: renamedAccount,
  editCategory: editedCategory,
  editTag: editedTag,
  addTransfer: transferred,
  splitItems: split,
  addNote: noted,
  editTransaction: edited,
  setAppearance: restyled,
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
    : 'The change could not be prepared: a name or an amount is missing, or nothing matches.';

export const settledAs = (
  proposals: readonly Proposal[],
  id: string,
  state: ProposalState,
): readonly Proposal[] =>
  proposals.map((proposal) =>
    proposal.id === id ? { ...proposal, state } : proposal,
  );
