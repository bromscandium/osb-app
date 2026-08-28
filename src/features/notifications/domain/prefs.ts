import { readSchedule, SCHEDULE_KEY, type NoticeSchedule } from './schedule';
import { readPrefs, type NoticePrefs } from './kinds';
import { readSetting } from '@/lib/db/repositories/settings';

export const NOTICE_PREFS_KEY = 'notifications.prefs';

export const noticePrefsKey = ['notifications', 'prefs'];

export const loadNoticePrefs = async (): Promise<NoticePrefs> =>
  readPrefs(await readSetting(NOTICE_PREFS_KEY));

export const loadNoticeSchedule = async (): Promise<NoticeSchedule> =>
  readSchedule(await readSetting(SCHEDULE_KEY));
