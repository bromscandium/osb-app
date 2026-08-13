import type { TranslationKey } from '@/lib/i18n/keys';

export const backgroundJobs = [
  'recurring',
  'budgets',
  'rates',
  'backup',
] as const;
export type BackgroundJob = (typeof backgroundJobs)[number];

export interface BackgroundJobEntry {
  key: BackgroundJob;
  labelKey: TranslationKey;
  hintKey: TranslationKey;
}

export const backgroundJobList: BackgroundJobEntry[] = [
  {
    key: 'recurring',
    labelKey: 'background.recurring',
    hintKey: 'background.recurringHint',
  },
  {
    key: 'budgets',
    labelKey: 'background.budgets',
    hintKey: 'background.budgetsHint',
  },
  {
    key: 'rates',
    labelKey: 'background.rates',
    hintKey: 'background.ratesHint',
  },
  {
    key: 'backup',
    labelKey: 'background.backup',
    hintKey: 'background.backupHint',
  },
];

export const BACKUP_EVERY_DAYS = 7;

const DAY_MS = 86_400_000;

export const dueForBackup = (
  lastAt: string | null,
  now: Date,
  everyDays = BACKUP_EVERY_DAYS,
): boolean => {
  if (!lastAt) return true;

  const last = Date.parse(lastAt);
  if (!Number.isFinite(last)) return true;

  return now.getTime() - last >= everyDays * DAY_MS;
};

export const MINIMUM_INTERVAL_MINUTES = 15;

export interface BackgroundReport {
  posted: number;
  alerted: number;
  ratesRefreshed: boolean;
  backedUp: boolean;
}

export const didSomething = (report: BackgroundReport): boolean =>
  report.posted > 0 ||
  report.alerted > 0 ||
  report.ratesRefreshed ||
  report.backedUp;
