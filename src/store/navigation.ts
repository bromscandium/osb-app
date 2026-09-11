import { create } from 'zustand';

import { DEFAULT_VISIBLE_TABS, normaliseTabConfig } from '@/config/tab-config';
import { readSetting, writeSetting } from '@/lib/db/repositories/settings';

const KEYS = {
  visibleTabs: 'preferences.visibleTabs',
  collapsedGroups: 'preferences.collapsedGroups',
} as const;

interface NavigationState {
  hydrated: boolean;
  visibleTabs: string[];
  collapsedGroups: string[];
  hydrate: () => Promise<void>;
  toggleGroup: (key: string) => Promise<void>;
  setVisibleTabs: (tabs: string[]) => Promise<void>;
}

export const useNavigationStore = create<NavigationState>((set, get) => ({
  hydrated: false,
  visibleTabs: DEFAULT_VISIBLE_TABS,
  collapsedGroups: [],

  hydrate: async () => {
    const [visibleTabs, collapsedGroups] = await Promise.all([
      readSetting(KEYS.visibleTabs),
      readSetting(KEYS.collapsedGroups),
    ]);

    set({
      hydrated: true,
      visibleTabs: normaliseTabConfig(
        visibleTabs ? visibleTabs.split(',') : DEFAULT_VISIBLE_TABS,
      ),
      collapsedGroups: collapsedGroups ? collapsedGroups.split(',') : [],
    });
  },

  toggleGroup: async (key) => {
    const current = get().collapsedGroups;
    const collapsedGroups = current.includes(key)
      ? current.filter((entry) => entry !== key)
      : [...current, key];

    set({ collapsedGroups });
    await writeSetting(KEYS.collapsedGroups, collapsedGroups.join(','));
  },

  setVisibleTabs: async (tabs) => {
    const visibleTabs = normaliseTabConfig(tabs);
    set({ visibleTabs });
    await writeSetting(KEYS.visibleTabs, visibleTabs.join(','));
  },
}));
