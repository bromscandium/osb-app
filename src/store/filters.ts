import { create } from 'zustand';

import {
  emptyFilter,
  type TransactionFilter,
} from '@/features/transactions/filter';

interface FilterState {
  filter: TransactionFilter;
  setFilter: (filter: TransactionFilter) => void;
  patch: (partial: Partial<TransactionFilter>) => void;
  reset: () => void;
}

/**
 * One filter for the whole app. Narrowing to an account or a month on the
 * transactions list should mean the calendar and the reports agree with it,
 * rather than making the user set the same thing again on each screen.
 */
export const useFilterStore = create<FilterState>((set) => ({
  filter: emptyFilter(),
  setFilter: (filter) => set({ filter }),
  patch: (partial) =>
    set((state) => ({ filter: { ...state.filter, ...partial } })),
  reset: () => set({ filter: emptyFilter() }),
}));
