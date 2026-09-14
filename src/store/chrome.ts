import type { ReactNode } from 'react';
import { create } from 'zustand';

export interface ChromeParts {
  action: ReactNode;
  above: ReactNode;
  below: ReactNode;
  shape: string;
}

interface ChromeState {
  parts: Record<string, ChromeParts>;
  set: (name: string, parts: ChromeParts) => void;
  clear: (name: string) => void;
}

export const useChromeStore = create<ChromeState>((set) => ({
  parts: {},

  set: (name, parts) =>
    set((state) => ({ parts: { ...state.parts, [name]: parts } })),

  clear: (name) =>
    set((state) => {
      if (!(name in state.parts)) return state;

      const held = { ...state.parts };
      delete held[name];

      return { parts: held };
    }),
}));
