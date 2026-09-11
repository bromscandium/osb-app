import { create } from 'zustand';

interface TabsState {
  here: string;
  jumpTo: (name: string) => void;
  report: (here: string, jumpTo: (name: string) => void) => void;
}

export const useTabsStore = create<TabsState>((set) => ({
  here: '',
  jumpTo: () => undefined,
  report: (here, jumpTo) => set({ here, jumpTo }),
}));
