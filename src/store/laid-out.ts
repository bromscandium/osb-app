import { create } from 'zustand';

interface LaidOutState {
  laidOut: boolean;
  markLaidOut: () => void;
}

export const useLaidOutStore = create<LaidOutState>((set) => ({
  laidOut: false,
  markLaidOut: () => set({ laidOut: true }),
}));
