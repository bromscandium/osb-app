import { create } from 'zustand';

import {
  emptyFilter,
  type TransactionFilter,
} from '@/features/transactions/domain/filter';

interface FilterState {
  filter: TransactionFilter;
  setFilter: (filter: TransactionFilter) => void;
  patch: (partial: Partial<TransactionFilter>) => void;
  reset: () => void;
}

export const useFilterStore = create<FilterState>((set) => ({
  filter: emptyFilter(),
  setFilter: (filter) => set({ filter }),
  patch: (partial) =>
    set((state) => ({ filter: { ...state.filter, ...partial } })),
  reset: () => set({ filter: emptyFilter() }),
}));
