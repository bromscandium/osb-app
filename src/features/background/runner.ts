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
import { transactionSummaryQuery } from '@/lib/db/repositories/transactions';
import { presentNotice } from '@/lib/notify/local';
import { channelFor } from '@/features/notifications/domain/channels';
import { useFormattingStore } from '@/store/formatting';
import { useRatesStore } from '@/store/rates';
import type { BudgetStage } from '@/features/budgets/domain/alerts';
import { createBackup } from '@/features/data/domain/backups';
import { asRhythm, dueForBackup, type BackgroundReport } from './domain/jobs';
import {
  within,
  BACKUP_MS,
  RATES_MS,
  SWEEP_MS,
} from './domain/deadline';
import { heldPassword } from '@/features/data/domain/backup-password';
import { uploadIfWanted } from '@/features/cloud/domain/upload';
import { sweepConnections } from '@/features/banks/domain/sweep';
import { draftFromNotices } from '@/features/notifications/domain/auto-draft';

const SEEN = 'budgets.seenStages';
const AUTO_BACKUP = 'background.autoBackup';
const LAST_BACKUP = 'background.lastBackupAt';

const readSeen = async (): Promise<Record<string, BudgetStage>> => {
  const stored = await readSetting(SEEN);
  if (!stored) return {};

  try {
    return JSON.parse(stored) as Record<string, BudgetStage>;
  } catch {
    return {};
  }
};

const checkBudgets = async (now: Date): Promise<number> => {
  const prefs = await loadNoticePrefs();
  if (!prefs.budgetNear.system && !prefs.budgetOver.system) return 0;

  const [budgets, rows, seen] = await Promise.all([
    budgetListQuery(),
    transactionSummaryQuery(),
    readSeen(),
  ]);

  const baseCurrency = useFormattingStore.getState().baseCurrency;
  const table = useRatesStore.getState().table;

  const states = readBudgets(
    budgets,
    rows,
    (budget) =>
      categoryLabel(budget.categoryId, budget.categoryName ?? '', i18next.t),
    baseCurrency,
    (currency) => rateBetween(currency, baseCurrency, table),
    now,
  );

  let alerted = 0;

  for (const alert of freshAlerts(states, seen)) {
    const kind = alert.stage === 'over' ? 'budgetOver' : 'budgetNear';
    if (!prefs[kind].system) continue;

    const sent = await presentNotice(
      {
        title: i18next.t(
          alert.stage === 'over' ? 'budgets.overTitle' : 'budgets.nearTitle',
        ),
        body: i18next.t(
          alert.stage === 'over' ? 'budgets.overBody' : 'budgets.nearBody',
          { name: alert.name },
        ),
      },
      channelFor(kind),
    );

    if (sent) alerted += 1;
  }

  await writeSetting(SEEN, JSON.stringify(stagesOf(states)));

  return alerted;
};

const tellAboutTheBank = async (written: number): Promise<boolean> => {
  if (written <= 0) return false;

  const prefs = await loadNoticePrefs();
  if (!prefs.bankWrote.system) return false;

  return presentNotice(
    {
      title: i18next.t('connections.wroteTitle'),
      body: i18next.t('connections.wroteBody', { count: written }),
    },
    channelFor('bankWrote'),
  );
};

const keepACopy = async (now: Date): Promise<boolean> => {
  const rhythm = asRhythm(await readSetting(AUTO_BACKUP));

  if (!dueForBackup(await readSetting(LAST_BACKUP), now, rhythm)) return false;

  await createBackup(await heldPassword());
  await writeSetting(LAST_BACKUP, now.toISOString());
  await uploadIfWanted(now);

  return true;
};

export const runBackgroundWork = async (
  now = new Date(),
): Promise<BackgroundReport> => {
  openLedger();

  await Promise.all([
    useFormattingStore.getState().hydrate(),
    useRatesStore.getState().hydrate(),
  ]);

  const caught = await draftFromNotices(now).catch(() => 0);

  const baseCurrency = useFormattingStore.getState().baseCurrency;

  const ratesRefreshed = await within(
    RATES_MS,
    async () =>
      (await useRatesStore.getState().refreshIfStale(baseCurrency)) !== null,
    false,
  );

  const table = useRatesStore.getState().table;

  const summary = await postDueRecurrences(now, table, baseCurrency);
  const alerted = await checkBudgets(now);

  const swept = await within(
    SWEEP_MS,
    () => sweepConnections(now, table, baseCurrency),
    { written: 0, synced: 0, failed: 0, locked: 0 },
  );

  await tellAboutTheBank(swept.written + caught);

  const backedUp = await within(BACKUP_MS, () => keepACopy(now), false);

  return {
    posted: summary.posted,
    alerted,
    ratesRefreshed,
    backedUp,
    synced: swept.written + caught,
  };
};
