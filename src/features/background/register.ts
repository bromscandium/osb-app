import * as BackgroundTask from 'expo-background-task';
import * as TaskManager from 'expo-task-manager';

import { anythingToSync } from '@/features/banks/domain/sweep';
import { loadNoticePrefs } from '@/features/notifications/domain/prefs';
import { noticeLinks } from '@/features/notifications/domain/catcher';
import {
  autoDrafting,
  AUTO_DRAFT_KEY as AUTO_DRAFT,
} from '@/features/notifications/domain/auto-draft-pref';
import { recurrenceListQuery } from '@/lib/db/repositories/recurrences';
import { readSetting, writeSetting } from '@/lib/db/repositories/settings';
import {
  anyDuty,
  asRhythm,
  didSomething,
  MINIMUM_INTERVAL_MINUTES,
  rhythmOff,
  rhythmText,
  type BackgroundDuties,
  type Rhythm,
} from './domain/jobs';
import { runBackgroundWork } from './runner';
import { errorName, logger, newRunId } from '@/lib/log';
import { flushLog } from '@/lib/log/sink';

export const TASK = 'osb-background-work';

const LAST_RUN = 'background.lastRunAt';
const LAST_WORK = 'background.lastWorkAt';
const AUTO_BACKUP = 'background.autoBackup';
const RATES_MODE = 'rates.mode';

const log = logger('bg');

TaskManager.defineTask(TASK, async () => {
  const runId = newRunId();
  const started = Date.now();

  log.info('task.start', { runId });

  try {
    const report = await runBackgroundWork(new Date(), runId);
    await writeSetting(LAST_RUN, new Date().toISOString());

    if (didSomething(report)) {
      await writeSetting(LAST_WORK, new Date().toISOString());
    }

    log.info('task.done', {
      runId,
      durationMs: Date.now() - started,
      ...report,
    });

    return BackgroundTask.BackgroundTaskResult.Success;
  } catch (failure) {
    log.error('task.failed', {
      runId,
      durationMs: Date.now() - started,
      error: errorName(failure),
    });

    return BackgroundTask.BackgroundTaskResult.Failed;
  } finally {
    flushLog();
  }
});

export const backupRhythm = async (): Promise<Rhythm> =>
  asRhythm(await readSetting(AUTO_BACKUP));

export const backgroundDuties = async (): Promise<BackgroundDuties> => {
  const [rhythm, mode, prefs, recurrences, connections, links, autoDraft] =
    await Promise.all([
      backupRhythm(),
      readSetting(RATES_MODE),
      loadNoticePrefs(),
      recurrenceListQuery(),
      anythingToSync(),
      noticeLinks(),
      readSetting(AUTO_DRAFT),
    ]);

  return {
    backups: !rhythmOff(rhythm),
    recurring: recurrences.some((row) => row.autoPost),
    budgets: prefs.budgetNear.system || prefs.budgetOver.system,
    rates: mode === 'daily',
    connections,
    notices: links.length > 0 && autoDrafting(autoDraft),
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

export const setBackupRhythm = async (rhythm: Rhythm): Promise<void> => {
  await writeSetting(AUTO_BACKUP, rhythmText(rhythm));
  await syncBackgroundTask();
};
