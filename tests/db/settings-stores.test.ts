import { beforeEach, describe, expect, it, mock } from 'bun:test';

import * as schema from '@/lib/db/schema';
import { mockLedger, mockSecrets, mockSettingsMirror } from './helpers';

const { db } = mockLedger();
const mirrored = mockSettingsMirror();

mockSecrets();

void mock.module('@modules/osb-icons', () => ({
  wearIcon: () => 'MainActivityIconDefault',
  hasIconSwitch: true,
}));

const { useNavigationStore } = await import('@/store/navigation');
const { useRatesStore } = await import('@/store/rates');
const { useAppearanceStore } = await import('@/store/appearance');

const store = async (entries: Record<string, string>): Promise<void> => {
  await db.delete(schema.settings);

  const rows = Object.entries(entries).map(([key, value]) => ({ key, value }));
  if (rows.length > 0) await db.insert(schema.settings).values(rows);
};

beforeEach(async () => {
  await store({});
  mirrored.clear();
});

describe('navigation hydrate', () => {
  it('falls back to defaults when nothing is stored', async () => {
    await useNavigationStore.getState().hydrate();

    const state = useNavigationStore.getState();
    expect(state.hydrated).toBe(true);
    expect(state.visibleTabs).toContain('index');
    expect(state.collapsedGroups).toEqual([]);
    expect(state.startNode).toBe('dashboard');
    expect(state.reportOrder[0]).toBe('overview');
    expect(state.hiddenReports).toEqual([]);
    expect(state.showIsland).toBe(true);
  });

  it('reads every stored preference', async () => {
    await store({
      'preferences.visibleTabs': 'index,budgets',
      'preferences.collapsedGroups': 'data,look',
      'preferences.startNode': 'assistant',
      'preferences.reportTabs': 'items,overview',
      'preferences.hiddenReportTabs': 'items',
      'preferences.showIsland': 'false',
    });

    await useNavigationStore.getState().hydrate();

    const state = useNavigationStore.getState();
    expect(state.visibleTabs).toContain('budgets');
    expect(state.collapsedGroups).toEqual(['data', 'look']);
    expect(state.startNode).toBe('assistant');
    expect(state.reportOrder.slice(0, 2)).toEqual(['items', 'overview']);
    expect(state.hiddenReports).toEqual(['items']);
    expect(state.showIsland).toBe(false);
  });

  it('ignores an unknown start node', async () => {
    await store({ 'preferences.startNode': 'elsewhere' });

    await useNavigationStore.getState().hydrate();

    expect(useNavigationStore.getState().startNode).toBe('dashboard');
  });
});

describe('rates refreshIfStale', () => {
  const refreshed: string[] = [];
  const fresh = { base: 'UAH', fetchedAt: new Date().toISOString(), rates: {} };

  beforeEach(() => {
    refreshed.length = 0;
    useRatesStore.setState({
      refresh: (base) => {
        refreshed.push(base);
        return Promise.resolve({ ...fresh, base });
      },
    });
  });

  it('leaves the rates alone unless the mode is daily', async () => {
    useRatesStore.setState({ mode: 'manual', table: null });

    expect(await useRatesStore.getState().refreshIfStale('UAH')).toBeNull();
    expect(refreshed).toEqual([]);
  });

  it('keeps a table fetched today in the same base', async () => {
    useRatesStore.setState({ mode: 'daily', table: fresh });

    expect(await useRatesStore.getState().refreshIfStale(' uah ')).toBeNull();
    expect(refreshed).toEqual([]);
  });

  it('refreshes a missing, old or other-base table', async () => {
    useRatesStore.setState({ mode: 'daily', table: null });
    await useRatesStore.getState().refreshIfStale('UAH');

    useRatesStore.setState({
      table: { ...fresh, fetchedAt: '2020-01-01T00:00:00.000Z' },
    });
    await useRatesStore.getState().refreshIfStale('UAH');

    useRatesStore.setState({ table: fresh });
    const table = await useRatesStore.getState().refreshIfStale('EUR');

    expect(refreshed).toEqual(['UAH', 'UAH', 'EUR']);
    expect(table?.base).toBe('EUR');
  });

  it('refreshes on open when the mode is launch', async () => {
    useRatesStore.setState({ mode: 'launch', table: fresh });

    await useRatesStore.getState().refreshOnOpen('UAH');

    expect(refreshed).toEqual(['UAH']);
  });
});

describe('appearance hydrate', () => {
  it('falls back to defaults when nothing is stored', async () => {
    await useAppearanceStore.getState().hydrate();

    const state = useAppearanceStore.getState();
    expect(state.hydrated).toBe(true);
    expect(state.themeMode).toBe('system');
    expect(state.fontScale).toBe(1);
    expect(state.useSystemFontScale).toBe(true);
    expect(state.accent).toBe('teal');
    expect(state.customSaturation).toBe(70);
    expect(state.customLightness).toBe(40);
    expect(state.appIcon).toBe('default');
  });

  it('reads stored choices and drops unknown ones', async () => {
    await store({
      'preferences.themeMode': 'dark',
      'preferences.fontScale': '1.2',
      'preferences.useSystemFontScale': 'false',
      'preferences.accent': 'no-such-accent',
      'preferences.customSaturation': '55',
      'preferences.customHue': '400',
    });

    await useAppearanceStore.getState().hydrate();

    const state = useAppearanceStore.getState();
    expect(state.themeMode).toBe('dark');
    expect(state.fontScale).toBeCloseTo(1.2);
    expect(state.useSystemFontScale).toBe(false);
    expect(state.accent).toBe('teal');
    expect(state.customSaturation).toBe(55);
    expect(state.customHue).toBe(40);
  });
});
