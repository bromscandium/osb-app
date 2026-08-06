import { create } from 'zustand';

import { DEFAULT_VISIBLE_TABS, normaliseTabConfig } from '@/config/tab-config';
import { readSetting, writeSetting } from '@/lib/db/repositories/settings';

const KEYS = {
  keepDrawerOpen: 'preferences.keepDrawerOpen',
  visibleTabs: 'preferences.visibleTabs',
} as const;

interface NavigationState {
  hydrated: boolean;
  atFirstTab: boolean;
  keepDrawerOpen: boolean;
  visibleTabs: string[];
  hydrate: () => Promise<void>;
  setAtFirstTab: (atFirstTab: boolean) => void;
  setKeepDrawerOpen: (value: boolean) => Promise<void>;
  setVisibleTabs: (tabs: string[]) => Promise<void>;
}

export const useNavigationStore = create<NavigationState>((set) => ({
  hydrated: false,
  atFirstTab: true,
  keepDrawerOpen: false,
  visibleTabs: DEFAULT_VISIBLE_TABS,

  hydrate: async () => {
    const [keepDrawerOpen, visibleTabs] = await Promise.all([
      readSetting(KEYS.keepDrawerOpen),
      readSetting(KEYS.visibleTabs),
    ]);

    set({
      hydrated: true,
      keepDrawerOpen: keepDrawerOpen === 'true',
      visibleTabs: normaliseTabConfig(
        visibleTabs ? visibleTabs.split(',') : DEFAULT_VISIBLE_TABS,
      ),
    });
  },

  setAtFirstTab: (atFirstTab) =>
    set((state) => (state.atFirstTab === atFirstTab ? state : { atFirstTab })),

  setKeepDrawerOpen: async (keepDrawerOpen) => {
    set({ keepDrawerOpen });
    await writeSetting(KEYS.keepDrawerOpen, String(keepDrawerOpen));
  },

  setVisibleTabs: async (tabs) => {
    const visibleTabs = normaliseTabConfig(tabs);
    set({ visibleTabs });
    await writeSetting(KEYS.visibleTabs, visibleTabs.join(','));
  },
}));
