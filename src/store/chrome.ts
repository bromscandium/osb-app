import type { ReactNode } from 'react';
import { create } from 'zustand';

interface ChromeState {
  action: ReactNode;
  below: ReactNode;
  setAction: (node: ReactNode) => void;
  setBelow: (node: ReactNode) => void;
}

export const useChromeStore = create<ChromeState>((set) => ({
  action: null,
  below: null,
  setAction: (action) => set({ action }),
  setBelow: (below) => set({ below }),
}));
