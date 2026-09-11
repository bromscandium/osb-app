import { create } from 'zustand';

import { readSetting, writeSetting } from '@/lib/db/repositories/settings';

const KEY = 'notices.confirmations';

interface NoticeUiState {
  confirmations: boolean;
  hydrated: boolean;
  hydrate: () => Promise<void>;
  setConfirmations: (value: boolean) => Promise<void>;
}

export const useNoticeUi = create<NoticeUiState>((set) => ({
  confirmations: true,
  hydrated: false,

  hydrate: async () => {
    const stored = await readSetting(KEY);

    set({
      confirmations:
        stored === null || stored === '' ? true : stored === 'true',
      hydrated: true,
    });
  },

  setConfirmations: async (value) => {
    set({ confirmations: value });
    await writeSetting(KEY, String(value));
  },
}));
