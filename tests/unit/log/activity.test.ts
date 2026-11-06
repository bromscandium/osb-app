import { describe, expect, it } from 'bun:test';
import i18next from 'i18next';

import { drainLog } from '@/lib/log';
import { labelIndex, routeOf, safeLabel } from '@/lib/log/activity';
import { logRow, logScreen, logSheet, logTap } from '@/lib/log/ui';

describe('a route in the log', () => {
  it('drops groups and keeps a dynamic segment as its placeholder', () => {
    expect(routeOf(['(editor)', 'transaction', '[id]'])).toBe(
      '/transaction/[id]',
    );
  });

  it('reads the root as a slash', () => {
    expect(routeOf([])).toBe('/');
    expect(routeOf(['(tabs)'])).toBe('/');
  });
});

describe('a safe label', () => {
  const index = labelIndex({
    common: { save: 'Save', cancel: 'Cancel' },
    tabs: { home: 'Home', again: 'Save' },
    count: 3,
  });

  it('is the key whose value is the visible label', () => {
    expect(safeLabel(index, 'Save')).toBe('common.save');
    expect(safeLabel(index, 'Home', 'House')).toBe('tabs.home');
  });

  it('never repeats text that is not a translation', () => {
    expect(safeLabel(index, 'Groceries at Silpo 420.50')).toBe('custom');
    expect(safeLabel(index, '')).toBe('custom');
    expect(safeLabel(index, null)).toBe('custom');
  });

  it('falls back to the icon name', () => {
    expect(safeLabel(index, 'Olena', 'Plus')).toBe('Plus');
    expect(safeLabel(index, undefined, 'Search')).toBe('Search');
  });

  it('is empty for a missing bundle', () => {
    expect(labelIndex(undefined).size).toBe(0);
  });
});

describe('the activity lines', () => {
  it('carry the screen, a key and a row number, never the text', async () => {
    await i18next.init({
      lng: 'en',
      resources: { en: { translation: { common: { save: 'Save' } } } },
    });
    drainLog();

    logScreen(['(editor)', 'transaction', '[id]']);
    logTap({ kind: 'button', label: 'Save' });
    logTap({ kind: 'press', label: 'Olena' });
    logRow('tags', 1);
    logSheet('open');

    const lines = drainLog().map((line) => line.slice(25));

    expect(lines).toEqual([
      'INFO  ui ui.screen screen=/transaction/[id]',
      'DEBUG ui ui.tap kind=button screen=/transaction/[id] label=common.save',
      'DEBUG ui ui.tap kind=press screen=/transaction/[id] label=custom',
      'DEBUG ui ui.row list=tags screen=/transaction/[id] row=2',
      'DEBUG ui ui.sheet.open screen=/transaction/[id]',
    ]);
  });
});
