import { useCallback } from 'react';

import { applyProposal } from '@/features/ai/domain/apply-proposal';
import type { PanelAccount, PanelCategory } from '@/features/ai/domain/panel';
import {
  settledAs,
  type Proposal,
  type ProposalState,
} from '@/features/ai/domain/proposal';
import { useChatStore } from '@/store/chat';

const mark = (messageId: string, proposalId: string, state: ProposalState) => {
  const { messages, setMessages } = useChatStore.getState();

  void setMessages(
    messages.map((message) =>
      message.id === messageId && message.from === 'assistant'
        ? {
            ...message,
            proposals: settledAs(message.proposals ?? [], proposalId, state),
          }
        : message,
    ),
  );
};

export const useProposals = (
  categories: readonly PanelCategory[],
  accounts: readonly PanelAccount[],
  baseCurrency: string,
) => {
  const apply = useCallback(
    async (proposal: Proposal, messageId: string) => {
      const applied = await applyProposal(proposal, {
        categories,
        accounts: accounts.filter((account) => !account.archived),
        baseCurrency,
        today: new Date().toISOString().slice(0, 10),
      });

      mark(messageId, proposal.id, applied ? 'applied' : 'failed');
    },
    [categories, accounts, baseCurrency],
  );

  const cancel = useCallback((proposal: Proposal, messageId: string) => {
    mark(messageId, proposal.id, 'cancelled');
  }, []);

  return { apply, cancel };
};
