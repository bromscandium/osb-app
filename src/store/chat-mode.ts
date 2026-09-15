import { create } from 'zustand';

import type { ChatMode } from '@/features/ai/domain/chat';

interface ChatModeState {
  mode: ChatMode;
  picking: boolean;
  setMode: (mode: ChatMode) => void;
  setPicking: (picking: boolean) => void;
}

export const useChatModeStore = create<ChatModeState>((set) => ({
  mode: 'read',
  picking: false,

  setMode: (mode) => set({ mode, picking: false }),
  setPicking: (picking) => set({ picking }),
}));
