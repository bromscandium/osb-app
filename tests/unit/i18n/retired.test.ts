import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';

type Tree = Record<string, unknown>;

const en = JSON.parse(
  readFileSync('src/lib/i18n/locales/en.json', 'utf8'),
) as Tree;

const held = (path: string): boolean => {
  let node: unknown = en;

  for (const step of path.split('.')) {
    if (typeof node !== 'object' || node === null) return false;
    node = (node as Tree)[step];
  }

  return node !== undefined;
};

const RETIRED = [
  'reports.allCategories',
  'cloud.connect',
  'cloud.fieldToken',
  'cloud.services',
  'cloud.autoUpload',
  'cloud.lastUpload',
  'faq.cloud.what',
  'faq.cloud.services',
  'faq.cloud.auto',
  'data.view.cloud',
  'connections.syncNow',
  'connections.syncedSome',
  'connections.rangeDays',
  'cloud.fieldUrl',
  'cloud.autoBackup',
  'cloud.neverBackedUp',
  'currency.metalsKey',
  'currency.refreshTitle',
  'settings.aiKey',
  'rates.title',
  'rates.mode',
  'appearance.themeHint',
  'appearance.surfaceHint',
  'appearance.accentHint',
  'appearance.appIconHint',
  'appearance.textSizeHint',
  'appearance.clockHint',
  'about.licence',
  'about.licenceHint',
  'about.donateHow',
  'about.donateWhere',
  'about.donateWhy',
  'about.donateNone',
  'appearance.moveUp',
  'appearance.moveDown',
  'transactions.sort',
  'transactions.sortBy',
  'transactions.sortDirection',
];

describe('strings whose screens are gone', () => {
  it('stay gone', () => {
    expect(RETIRED.filter(held)).toEqual([]);
  });

  it('did not take the living ones with them', () => {
    const alive = [
      'connections.lastSynced',
      'currency.current',
      'currency.title',
      'rates.refresh',
      'rates.lastUpdated',
    ];

    expect(alive.filter((key) => !held(key))).toEqual([]);
  });

  it('leaves the settings key that only looks like one of them', () => {
    const store = readFileSync('src/store/rates.ts', 'utf8');
    const background = readFileSync(
      'src/features/background/register.ts',
      'utf8',
    );

    expect(store).toContain("'rates.mode'");
    expect(background).toContain("'rates.mode'");
  });
});
