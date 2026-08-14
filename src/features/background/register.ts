import * as BackgroundTask from 'expo-background-task';
import * as TaskManager from 'expo-task-manager';

import { loadNoticePrefs } from '@/features/notifications/hooks/useNoticePrefs';
import { recurrenceListQuery } from '@/lib/db/repositories/recurrences';
import { readSetting, writeSetting } from '@/lib/db/repositories/settings';
import {
  anyDuty,
  asBackupDays,
  BACKUP_OFF,
  didSomething,
  MINIMUM_INTERVAL_MINUTES,
  type BackgroundDuties,
} from './domain/jobs';
import { runBackgroundWork } from './runner';

export const TASK = 'osb-background-work';

const LAST_RUN = 'background.lastRunAt';
const LAST_WORK = 'background.lastWorkAt';
const AUTO_BACKUP = 'background.autoBackup';
const RATES_MODE = 'rates.mode';

TaskManager.defineTask(TASK, async () => {
  try {
    const report = await runBackgroundWork();
    await writeSetting(LAST_RUN, new Date().toISOString());

    if (didSomething(report)) {
      await writeSetting(LAST_WORK, new Date().toISOString());
    }

    return BackgroundTask.BackgroundTaskResult.Success;
  } catch {
    return BackgroundTask.BackgroundTaskResult.Failed;
  }
});

export const backgroundAvailable = async (): Promise<boolean> =>
  (await BackgroundTask.getStatusAsync()) ===
  BackgroundTask.BackgroundTaskStatus.Available;

export const lastBackgroundRun = (): Promise<string | null> =>
  readSetting(LAST_RUN);

export const lastBackgroundWork = (): Promise<string | null> =>
  readSetting(LAST_WORK);

export const backupDays = async (): Promise<number> =>
  asBackupDays(await readSetting(AUTO_BACKUP));

export const backgroundDuties = async (): Promise<BackgroundDuties> => {
  const [days, mode, prefs, recurrences] = await Promise.all([
    backupDays(),
    readSetting(RATES_MODE),
    loadNoticePrefs(),
    recurrenceListQuery,
  ]);

  return {
    backups: days !== BACKUP_OFF,
    recurring: recurrences.some((row) => row.autoPost),
    budgets: prefs.budgetNear.system || prefs.budgetOver.system,
    rates: mode === 'daily',
  };
};

export const syncBackgroundTask = async (): Promise<void> => {
  const wanted = anyDuty(await backgroundDuties());
  const registered = await TaskManager.isTaskRegisteredAsync(TASK);

  if (wanted && !registered) {
    await BackgroundTask.registerTaskAsync(TASK, {
      minimumInterval: MINIMUM_INTERVAL_MINUTES,
    });
  }

  if (!wanted && registered) await BackgroundTask.unregisterTaskAsync(TASK);
};

export const setBackupDays = async (days: number): Promise<void> => {
  await writeSetting(AUTO_BACKUP, String(asBackupDays(days)));
  await syncBackgroundTask();
};
