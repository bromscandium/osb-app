import { useCallback } from 'react';

import { applyProposal } from '@/features/ai/domain/apply-proposal';
import type { PanelAccount, PanelCategory } from '@/features/ai/domain/panel';
import {
  settledAs,
  type Proposal,
  type ProposalState,
} from '@/features/ai/domain/proposal';
import { useChatStore } from '@/store/chat';
import { useRatesStore } from '@/store/rates';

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
  tags: readonly { id: string; name: string }[],
  baseCurrency: string,
) => {
  const apply = useCallback(
    async (proposal: Proposal, messageId: string) => {
      const applied = await applyProposal(proposal, {
        categories,
        accounts: accounts.filter((account) => !account.archived),
        tags,
        table: useRatesStore.getState().table,
        baseCurrency,
        today: new Date().toISOString().slice(0, 10),
      });

      mark(messageId, proposal.id, applied ? 'applied' : 'failed');
    },
    [categories, accounts, tags, baseCurrency],
  );

  const cancel = useCallback((proposal: Proposal, messageId: string) => {
    mark(messageId, proposal.id, 'cancelled');
  }, []);

  return { apply, cancel };
};
