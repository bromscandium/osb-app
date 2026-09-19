import { create } from 'zustand';

interface LockUiState {
  locked: boolean;
  hold: (locked: boolean) => void;
}

export const useLockUi = create<LockUiState>((set) => ({
  locked: false,
  hold: (locked) => set({ locked }),
}));
