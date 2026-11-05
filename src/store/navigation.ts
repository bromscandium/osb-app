import { create } from 'zustand';

import { DEFAULT_VISIBLE_TABS, normaliseTabConfig } from '@/config/tab-config';
import {
  hiddenTabs,
  orderedTabs,
  panelsFromShown,
  type ReportTab,
} from '@/features/reports/domain/tabs';
import { readSetting, writeSetting } from '@/lib/db/repositories/settings';

const KEYS = {
  visibleTabs: 'preferences.visibleTabs',
  collapsedGroups: 'preferences.collapsedGroups',
  startNode: 'preferences.startNode',
  reportTabs: 'preferences.reportTabs',
  hiddenReportTabs: 'preferences.hiddenReportTabs',
  showIsland: 'preferences.showIsland',
} as const;

export const startNodes = ['dashboard', 'assistant'] as const;
export type StartNode = (typeof startNodes)[number];

interface NavigationState {
  hydrated: boolean;
  visibleTabs: string[];
  collapsedGroups: string[];
  startNode: StartNode;
  reportOrder: ReportTab[];
  hiddenReports: ReportTab[];
  showIsland: boolean;
  hydrate: () => Promise<void>;
  setStartNode: (node: StartNode) => Promise<void>;
  toggleGroup: (key: string) => Promise<void>;
  setVisibleTabs: (tabs: string[]) => Promise<void>;
  setReportPanels: (shown: string[]) => Promise<void>;
  setShowIsland: (shown: boolean) => Promise<void>;
}

export const useNavigationStore = create<NavigationState>((set, get) => ({
  hydrated: false,
  visibleTabs: DEFAULT_VISIBLE_TABS,
  collapsedGroups: [],
  startNode: 'dashboard',
  reportOrder: orderedTabs([]),
  hiddenReports: [],
  showIsland: true,

  hydrate: async () => {
    const [
      visibleTabs,
      collapsedGroups,
      startNode,
      reportOrder,
      hidden,
      island,
    ] = await Promise.all([
      readSetting(KEYS.visibleTabs),
      readSetting(KEYS.collapsedGroups),
      readSetting(KEYS.startNode),
      readSetting(KEYS.reportTabs),
      readSetting(KEYS.hiddenReportTabs),
      readSetting(KEYS.showIsland),
    ]);

    set({
      hydrated: true,
      visibleTabs: normaliseTabConfig(
        visibleTabs ? visibleTabs.split(',') : DEFAULT_VISIBLE_TABS,
      ),
      collapsedGroups: collapsedGroups ? collapsedGroups.split(',') : [],
      startNode: startNode === 'assistant' ? 'assistant' : 'dashboard',
      reportOrder: orderedTabs(reportOrder ? reportOrder.split(',') : []),
      hiddenReports: hiddenTabs(hidden ? hidden.split(',') : []),
      showIsland: island !== 'false',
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

  setShowIsland: async (showIsland) => {
    set({ showIsland });
    await writeSetting(KEYS.showIsland, String(showIsland));
  },

  setStartNode: async (startNode) => {
    set({ startNode });
    await writeSetting(KEYS.startNode, startNode);
  },

  setReportPanels: async (shown) => {
    const { order, hidden } = panelsFromShown(shown, get().reportOrder);
    set({ reportOrder: order, hiddenReports: hidden });
    await Promise.all([
      writeSetting(KEYS.reportTabs, order.join(',')),
      writeSetting(KEYS.hiddenReportTabs, hidden.join(',')),
    ]);
  },

  setVisibleTabs: async (tabs) => {
    const visibleTabs = normaliseTabConfig(tabs);
    set({ visibleTabs });
    await writeSetting(KEYS.visibleTabs, visibleTabs.join(','));
  },
}));
