import type { TranslationKey } from '@/lib/i18n/keys';
import type { NoticeKind } from './kinds';

export const noticeChannels3 = ['limits', 'reminders', 'sync'] as const;

export type NoticeChannelId = (typeof noticeChannels3)[number];

export type ChannelLoudness = 'high' | 'default' | 'low';

export interface ChannelEntry {
  id: NoticeChannelId;
  labelKey: TranslationKey;
  hintKey: TranslationKey;
  loudness: ChannelLoudness;
}

export const channelList: readonly ChannelEntry[] = [
  {
    id: 'limits',
    labelKey: 'notifications.channelLimits',
    hintKey: 'notifications.channelLimitsHint',
    loudness: 'high',
  },
  {
    id: 'reminders',
    labelKey: 'notifications.channelReminders',
    hintKey: 'notifications.channelRemindersHint',
    loudness: 'default',
  },
  {
    id: 'sync',
    labelKey: 'notifications.channelSync',
    hintKey: 'notifications.channelSyncHint',
    loudness: 'low',
  },
];

const BY_KIND: Record<NoticeKind, NoticeChannelId> = {
  budgetOver: 'limits',
  budgetNear: 'reminders',
  recurringDue: 'reminders',
  vaultExpiry: 'reminders',
  draftsWaiting: 'reminders',
  bankWrote: 'sync',
};

export const channelFor = (kind: NoticeKind): NoticeChannelId => BY_KIND[kind];
