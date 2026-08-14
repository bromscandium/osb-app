import type { TranslationKey } from '@/lib/i18n/keys';

export const backgroundJobs = [
  'recurring',
  'budgets',
  'rates',
  'backups',
  'connections',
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
  {
    key: 'connections',
    labelKey: 'background.connections',
    hintKey: 'background.connectionsHint',
    whereKey: 'background.whereConnections',
  },
];

export const rhythmUnits = ['hour', 'day', 'week'] as const;
export type RhythmUnit = (typeof rhythmUnits)[number];

export interface Rhythm {
  every: number;
  unit: RhythmUnit;
}

export const RHYTHM_OFF: Rhythm = { every: 0, unit: 'day' };
export const RHYTHM_DEFAULT: Rhythm = { every: 1, unit: 'week' };

const HOUR_MS = 3_600_000;

export const UNIT_MS: Record<RhythmUnit, number> = {
  hour: HOUR_MS,
  day: 24 * HOUR_MS,
  week: 7 * 24 * HOUR_MS,
};

export const UNIT_LABELS: Record<RhythmUnit, TranslationKey> = {
  hour: 'backup.everyHours',
  day: 'backup.everyDays',
  week: 'backup.everyWeeks',
};

const MOST: Record<RhythmUnit, number> = { hour: 24 * 7, day: 365, week: 52 };

export const clampEvery = (every: number, unit: RhythmUnit): number =>
  Math.min(MOST[unit], Math.max(1, Math.floor(every)));

export const rhythmOff = (rhythm: Rhythm): boolean => rhythm.every <= 0;

export const asRhythm = (stored: string | number | null): Rhythm => {
  const text = String(stored ?? '').trim();

  if (text.length === 0) return RHYTHM_OFF;

  const [count = '', named = ''] = text.split(':');
  const unit = rhythmUnits.find((value) => value === named) ?? 'day';
  const every = Math.floor(Number(count));

  if (!Number.isFinite(every) || every <= 0) return RHYTHM_OFF;

  return { every: clampEvery(every, unit), unit };
};

export const rhythmText = (rhythm: Rhythm): string =>
  rhythmOff(rhythm)
    ? String(RHYTHM_OFF.every)
    : `${clampEvery(rhythm.every, rhythm.unit)}:${rhythm.unit}`;

export const rhythmMs = (rhythm: Rhythm): number =>
  clampEvery(rhythm.every, rhythm.unit) * UNIT_MS[rhythm.unit];

export const dueForBackup = (
  lastAt: string | null,
  now: Date,
  rhythm: Rhythm,
): boolean => {
  if (rhythmOff(rhythm)) return false;
  if (!lastAt) return true;

  const last = Date.parse(lastAt);
  if (!Number.isFinite(last)) return true;

  return now.getTime() - last >= rhythmMs(rhythm);
};

export const MINIMUM_INTERVAL_MINUTES = 15;

export interface BackgroundReport {
  posted: number;
  alerted: number;
  ratesRefreshed: boolean;
  backedUp: boolean;
  synced: number;
}

export const didSomething = (report: BackgroundReport): boolean =>
  report.posted > 0 ||
  report.alerted > 0 ||
  report.ratesRefreshed ||
  report.backedUp ||
  report.synced > 0;

export interface BackgroundDuties {
  backups: boolean;
  recurring: boolean;
  budgets: boolean;
  rates: boolean;
  connections: boolean;
}

export const anyDuty = (duties: BackgroundDuties): boolean =>
  Object.values(duties).some(Boolean);

export const dutyList = (duties: BackgroundDuties): BackgroundJob[] =>
  backgroundJobList.filter((job) => duties[job.key]).map((job) => job.key);
