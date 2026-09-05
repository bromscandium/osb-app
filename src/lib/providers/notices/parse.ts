import { readNotice } from './read';
import type { BankApp, Notice, ParsedNotice } from './types';

export const appFor = (
  notice: Notice,
  apps: readonly BankApp[],
): BankApp | null =>
  apps.find((app) => app.packages.includes(notice.packageName)) ?? null;

const readWith = (notice: Notice, app: BankApp): ParsedNotice | null => {
  const held = readNotice(notice.title, notice.text, app.defaultCurrency);
  if (!held) return null;

  return {
    ...held,
    institutionId: app.institutionId,
    occurredAt: notice.postedAt,
    source: `${notice.title} ${notice.text}`.replace(/\s+/gu, ' ').trim(),
  };
};

export const parseNotice = (
  notice: Notice,
  apps: readonly BankApp[],
): ParsedNotice | null => {
  const app = appFor(notice, apps);
  if (app) return readWith(notice, app);

  const generic = apps.find((one) => one.packages.length === 0);

  return generic ? readWith(notice, generic) : null;
};
