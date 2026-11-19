import type { TranslationKey } from '@/lib/i18n/keys';
import type { NoticeKind } from './kinds';

export const noticeChannelIds = [
  'budget_near_tuned',
  'budget_over_tuned',
  'recurring_due_tuned',
  'drafts_waiting_tuned',
  'daily_digest',
  'sync',
] as const;

export type NoticeChannelId = (typeof noticeChannelIds)[number];

export const retiredChannelIds = [
  'osb',
  'limits',
  'reminders',
  'budget_near',
  'budget_over',
  'recurring_due',
  'drafts_waiting',
] as const;

export type ChannelLoudness = 'high' | 'default' | 'low';

export interface ChannelEntry {
  id: NoticeChannelId;
  labelKey: TranslationKey;
  hintKey: TranslationKey;
  loudness: ChannelLoudness;
  sound: string | null;
}

export const channelList: readonly ChannelEntry[] = [
  {
    id: 'budget_near_tuned',
    labelKey: 'notifications.channelBudgetNear',
    hintKey: 'notifications.channelBudgetNearHint',
    loudness: 'default',
    sound: 'budget_near.wav',
  },
  {
    id: 'budget_over_tuned',
    labelKey: 'notifications.channelBudgetOver',
    hintKey: 'notifications.channelBudgetOverHint',
    loudness: 'high',
    sound: 'budget_over.wav',
  },
  {
    id: 'recurring_due_tuned',
    labelKey: 'notifications.channelRecurringDue',
    hintKey: 'notifications.channelRecurringDueHint',
    loudness: 'default',
    sound: 'recurring_due.wav',
  },
  {
    id: 'drafts_waiting_tuned',
    labelKey: 'notifications.channelDraftsWaiting',
    hintKey: 'notifications.channelDraftsWaitingHint',
    loudness: 'default',
    sound: 'drafts_waiting.wav',
  },
  {
    id: 'daily_digest',
    labelKey: 'notifications.channelDailyDigest',
    hintKey: 'notifications.channelDailyDigestHint',
    loudness: 'low',
    sound: 'daily_digest.wav',
  },
  {
    id: 'sync',
    labelKey: 'notifications.channelSync',
    hintKey: 'notifications.channelSyncHint',
    loudness: 'low',
    sound: null,
  },
];

const BY_KIND: Record<NoticeKind, NoticeChannelId> = {
  budgetNear: 'budget_near_tuned',
  budgetOver: 'budget_over_tuned',
  recurringDue: 'recurring_due_tuned',
  draftsWaiting: 'drafts_waiting_tuned',
  dailyDigest: 'daily_digest',
};

export const channelFor = (kind: NoticeKind): NoticeChannelId => BY_KIND[kind];

export const soundFor = (id: NoticeChannelId): string | null =>
  channelList.find((entry) => entry.id === id)?.sound ?? null;
