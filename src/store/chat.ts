import { create } from 'zustand';

import { readSetting, writeSetting } from '@/lib/db/repositories/settings';
import type { ChatMessage } from '@/features/ai/domain/chat';

const KEYS = {
  messages: 'ai.chat.messages',
  lastAt: 'ai.chat.lastAt',
} as const;

const parse = (stored: string | null): ChatMessage[] => {
  if (!stored) return [];

  try {
    const held: unknown = JSON.parse(stored);

    return Array.isArray(held) ? (held as ChatMessage[]) : [];
  } catch {
    return [];
  }
};

interface ChatState {
  hydrated: boolean;
  messages: ChatMessage[];
  hydrate: () => Promise<void>;
  setMessages: (messages: ChatMessage[]) => Promise<void>;
  clear: () => Promise<void>;
}

export const useChatStore = create<ChatState>((set) => ({
  hydrated: false,
  messages: [],

  hydrate: async () => {
    const stored = await readSetting(KEYS.messages);

    set({ hydrated: true, messages: parse(stored) });
  },

  setMessages: async (messages) => {
    set({ messages });

    await writeSetting(KEYS.messages, JSON.stringify(messages));
  },

  clear: async () => {
    set({ messages: [] });

    await Promise.all([
      writeSetting(KEYS.messages, ''),
      writeSetting(KEYS.lastAt, ''),
    ]);
  },
}));
