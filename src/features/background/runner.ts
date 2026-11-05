import i18next from 'i18next';

import { categoryLabel } from '@/features/categories/domain/system';
import { freshAlerts, stagesOf } from '@/features/budgets/domain/alerts';
import { readBudgets } from '@/features/budgets/domain/state';
import { loadNoticePrefs } from '@/features/notifications/domain/prefs';
import { rateBetween } from '@/features/rates/domain/api';
import { openLedger } from '@/lib/db/client';
import { budgetListQuery } from '@/lib/db/repositories/budgets';
import { postDueRecurrences } from '@/lib/db/repositories/recurrences';
import { readSetting, writeSetting } from '@/lib/db/repositories/settings';
import { spendingRowsQuery } from '@/lib/db/repositories/transactions';
import { presentNotice } from '@/lib/notify/local';
import { channelFor } from '@/features/notifications/domain/channels';
import { useFormattingStore } from '@/store/formatting';
import { useRatesStore } from '@/store/rates';
import type { BudgetStage } from '@/features/budgets/domain/alerts';
import { createBackup } from '@/features/data/domain/backups';
import { asRhythm, dueForBackup, type BackgroundReport } from './domain/jobs';
import { within, BACKUP_MS, RATES_MS, SWEEP_MS } from './domain/deadline';
import { heldPassword } from '@/features/data/domain/backup-password';
import { sweepConnections } from '@/features/banks/domain/sweep';
import { draftFromNotices } from '@/features/notifications/domain/auto-draft';
import { errorName, logger } from '@/lib/log';

const SEEN = 'budgets.seenStages';
const AUTO_BACKUP = 'background.autoBackup';
const LAST_BACKUP = 'background.lastBackupAt';

const log = logger('bg');

const readSeen = async (): Promise<Record<string, BudgetStage>> => {
  const stored = await readSetting(SEEN);
  if (!stored) return {};

  try {
    return JSON.parse(stored) as Record<string, BudgetStage>;
  } catch {
    return {};
  }
};

const noticeFor = (alert: { stage: string; name: string }) => {
  const over = alert.stage === 'over';

  return {
    title: i18next.t(over ? 'budgets.overTitle' : 'budgets.nearTitle'),
    body: i18next.t(over ? 'budgets.overBody' : 'budgets.nearBody', {
      name: alert.name,
    }),
  };
};

const checkBudgets = async (now: Date): Promise<number> => {
  const prefs = await loadNoticePrefs();
  if (!prefs.budgetNear.system && !prefs.budgetOver.system) return 0;

  const [budgets, rows, seen] = await Promise.all([
    budgetListQuery(),
    spendingRowsQuery(),
    readSeen(),
  ]);

  const baseCurrency = useFormattingStore.getState().baseCurrency;
  const table = useRatesStore.getState().table;

  const states = readBudgets(budgets, rows, {
    names: (budget) =>
      categoryLabel(budget.categoryId, budget.categoryName ?? '', i18next.t),
    baseCurrency,
    rateTo: (currency) => rateBetween(currency, baseCurrency, table),
    today: now,
  });

  let alerted = 0;

  for (const alert of freshAlerts(states, seen)) {
    const kind = alert.stage === 'over' ? 'budgetOver' : 'budgetNear';
    if (!prefs[kind].system) continue;

    const sent = await presentNotice(noticeFor(alert), channelFor(kind));

    if (sent) alerted += 1;
  }

  await writeSetting(SEEN, JSON.stringify(stagesOf(states)));

  return alerted;
};

const keepACopy = async (now: Date): Promise<boolean> => {
  const rhythm = asRhythm(await readSetting(AUTO_BACKUP));

  if (!dueForBackup(await readSetting(LAST_BACKUP), now, rhythm)) return false;

  await createBackup(await heldPassword());
  await writeSetting(LAST_BACKUP, now.toISOString());

  return true;
};

export const runBackgroundWork = async (
  now = new Date(),
  runId = '',
): Promise<BackgroundReport> => {
  const stage = (name: string, fields: Record<string, number | boolean>) =>
    log.info(`stage.${name}`, { runId, ...fields });

  openLedger();

  await Promise.all([
    useFormattingStore.getState().hydrate(),
    useRatesStore.getState().hydrate(),
  ]);

  const caught = await draftFromNotices(now).catch((failure: unknown) => {
    log.warn('stage.notices.failed', { runId, error: errorName(failure) });

    return 0;
  });
  stage('notices', { drafted: caught });

  const baseCurrency = useFormattingStore.getState().baseCurrency;

  const ratesRefreshed = await within(
    RATES_MS,
    async () =>
      (await useRatesStore.getState().refreshIfStale(baseCurrency)) !== null,
    false,
  );
  stage('rates', { refreshed: ratesRefreshed });

  const table = useRatesStore.getState().table;

  const summary = await postDueRecurrences(now, table, baseCurrency);
  stage('recurring', { posted: summary.posted });
  const alerted = await checkBudgets(now);
  stage('budgets', { alerted });

  const swept = await within(
    SWEEP_MS,
    () => sweepConnections(now, table, baseCurrency),
    { written: 0, synced: 0, failed: 0 },
  );
  stage('banks', { ...swept });

  const backedUp = await within(BACKUP_MS, () => keepACopy(now), false);
  stage('backup', { backedUp });

  return {
    posted: summary.posted,
    alerted,
    ratesRefreshed,
    backedUp,
    synced: swept.written + caught,
  };
};
