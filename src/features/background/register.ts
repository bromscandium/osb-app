import * as BackgroundTask from 'expo-background-task';
import * as TaskManager from 'expo-task-manager';

import { readSetting, writeSetting } from '@/lib/db/repositories/settings';
import { didSomething, MINIMUM_INTERVAL_MINUTES } from './domain/jobs';
import { runBackgroundWork } from './runner';

export const TASK = 'osb-background-work';
const ENABLED = 'background.enabled';
const LAST_RUN = 'background.lastRunAt';
const LAST_WORK = 'background.lastWorkAt';
const AUTO_BACKUP = 'background.autoBackup';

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

export const backgroundEnabled = async (): Promise<boolean> =>
  (await readSetting(ENABLED)) === 'true';

export const lastBackgroundRun = (): Promise<string | null> =>
  readSetting(LAST_RUN);

export const lastBackgroundWork = (): Promise<string | null> =>
  readSetting(LAST_WORK);

export const autoBackupEnabled = async (): Promise<boolean> =>
  (await readSetting(AUTO_BACKUP)) === 'true';

export const setAutoBackup = (value: boolean): Promise<void> =>
  writeSetting(AUTO_BACKUP, String(value));

const start = async (): Promise<void> => {
  await BackgroundTask.registerTaskAsync(TASK, {
    minimumInterval: MINIMUM_INTERVAL_MINUTES,
  });
};

const stop = async (): Promise<void> => {
  if (await TaskManager.isTaskRegisteredAsync(TASK)) {
    await BackgroundTask.unregisterTaskAsync(TASK);
  }
};

export const setBackgroundEnabled = async (value: boolean): Promise<void> => {
  await writeSetting(ENABLED, String(value));

  if (value) await start();
  else await stop();
};

export const syncBackgroundTask = async (): Promise<void> => {
  const wanted = await backgroundEnabled();
  const registered = await TaskManager.isTaskRegisteredAsync(TASK);

  if (wanted && !registered) await start();
  if (!wanted && registered) await stop();
};
