import { create } from 'zustand';

import { DEFAULT_VISIBLE_TABS, normaliseTabConfig } from '@/config/tab-config';
import { orderedTabs, type ReportTab } from '@/features/reports/domain/tabs';
import { readSetting, writeSetting } from '@/lib/db/repositories/settings';

const KEYS = {
  visibleTabs: 'preferences.visibleTabs',
  collapsedGroups: 'preferences.collapsedGroups',
  startNode: 'preferences.startNode',
  reportTabs: 'preferences.reportTabs',
} as const;

export const startNodes = ['dashboard', 'assistant'] as const;
export type StartNode = (typeof startNodes)[number];

interface NavigationState {
  hydrated: boolean;
  visibleTabs: string[];
  collapsedGroups: string[];
  startNode: StartNode;
  reportOrder: ReportTab[];
  hydrate: () => Promise<void>;
  setStartNode: (node: StartNode) => Promise<void>;
  toggleGroup: (key: string) => Promise<void>;
  setVisibleTabs: (tabs: string[]) => Promise<void>;
  setReportOrder: (order: ReportTab[]) => Promise<void>;
}

export const useNavigationStore = create<NavigationState>((set, get) => ({
  hydrated: false,
  visibleTabs: DEFAULT_VISIBLE_TABS,
  collapsedGroups: [],
  startNode: 'dashboard',
  reportOrder: orderedTabs([]),

  hydrate: async () => {
    const [visibleTabs, collapsedGroups, startNode, reportOrder] =
      await Promise.all([
        readSetting(KEYS.visibleTabs),
        readSetting(KEYS.collapsedGroups),
        readSetting(KEYS.startNode),
        readSetting(KEYS.reportTabs),
      ]);

    set({
      hydrated: true,
      visibleTabs: normaliseTabConfig(
        visibleTabs ? visibleTabs.split(',') : DEFAULT_VISIBLE_TABS,
      ),
      collapsedGroups: collapsedGroups ? collapsedGroups.split(',') : [],
      startNode: startNode === 'assistant' ? 'assistant' : 'dashboard',
      reportOrder: orderedTabs(reportOrder ? reportOrder.split(',') : []),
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

  setStartNode: async (startNode) => {
    set({ startNode });
    await writeSetting(KEYS.startNode, startNode);
  },

  setReportOrder: async (order) => {
    const reportOrder = orderedTabs(order);
    set({ reportOrder });
    await writeSetting(KEYS.reportTabs, reportOrder.join(','));
  },

  setVisibleTabs: async (tabs) => {
    const visibleTabs = normaliseTabConfig(tabs);
    set({ visibleTabs });
    await writeSetting(KEYS.visibleTabs, visibleTabs.join(','));
  },
}));
