import type { ReactNode } from 'react';
import { create } from 'zustand';

interface ChromeState {
  action: ReactNode;
  above: ReactNode;
  below: ReactNode;
  set: (parts: {
    action: ReactNode;
    above: ReactNode;
    below: ReactNode;
  }) => void;
}

export const useChromeStore = create<ChromeState>((set) => ({
  action: null,
  above: null,
  below: null,
  set: (parts) => set(parts),
}));
