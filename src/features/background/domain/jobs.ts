import type { TranslationKey } from '@/lib/i18n/keys';

export const backgroundJobs = ['recurring', 'budgets', 'rates'] as const;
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
];

export const MINIMUM_INTERVAL_MINUTES = 15;

export interface BackgroundReport {
  posted: number;
  alerted: number;
  ratesRefreshed: boolean;
}

export const didSomething = (report: BackgroundReport): boolean =>
  report.posted > 0 || report.alerted > 0 || report.ratesRefreshed;
