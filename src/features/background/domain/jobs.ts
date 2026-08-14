import type { TranslationKey } from '@/lib/i18n/keys';

export const backgroundJobs = [
  'recurring',
  'budgets',
  'rates',
  'backups',
] as const;
export type BackgroundJob = (typeof backgroundJobs)[number];

export interface BackgroundJobEntry {
  key: BackgroundJob;
  labelKey: TranslationKey;
  hintKey: TranslationKey;
  whereKey: TranslationKey;
}

export const backgroundJobList: BackgroundJobEntry[] = [
  {
    key: 'recurring',
    labelKey: 'background.recurring',
    hintKey: 'background.recurringHint',
    whereKey: 'background.whereRecurring',
  },
  {
    key: 'budgets',
    labelKey: 'background.budgets',
    hintKey: 'background.budgetsHint',
    whereKey: 'background.whereBudgets',
  },
  {
    key: 'rates',
    labelKey: 'background.rates',
    hintKey: 'background.ratesHint',
    whereKey: 'background.whereRates',
  },
  {
    key: 'backups',
    labelKey: 'background.backup',
    hintKey: 'background.backupHint',
    whereKey: 'background.whereBackups',
  },
];

export const BACKUP_OFF = 0;
export const BACKUP_DAYS_MIN = 1;
export const BACKUP_DAYS_MAX = 365;
export const BACKUP_DAYS_DEFAULT = 7;

export const asBackupDays = (value: string | number | null): number => {
  const days = Math.floor(Number(value));

  if (!Number.isFinite(days) || days <= 0) return BACKUP_OFF;

  return Math.min(BACKUP_DAYS_MAX, Math.max(BACKUP_DAYS_MIN, days));
};

const DAY_MS = 86_400_000;

export const dueForBackup = (
  lastAt: string | null,
  now: Date,
  days: number,
): boolean => {
  if (asBackupDays(days) === BACKUP_OFF) return false;
  if (!lastAt) return true;

  const last = Date.parse(lastAt);
  if (!Number.isFinite(last)) return true;

  return now.getTime() - last >= asBackupDays(days) * DAY_MS;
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

export interface BackgroundDuties {
  backups: boolean;
  recurring: boolean;
  budgets: boolean;
  rates: boolean;
}

export const anyDuty = (duties: BackgroundDuties): boolean =>
  Object.values(duties).some(Boolean);

export const dutyList = (duties: BackgroundDuties): BackgroundJob[] =>
  backgroundJobList.filter((job) => duties[job.key]).map((job) => job.key);
