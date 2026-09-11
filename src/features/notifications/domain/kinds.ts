import type { TranslationKey } from '@/lib/i18n/keys';

export const noticeKinds = [
  'budgetNear',
  'budgetOver',
  'recurringDue',
  'vaultExpiry',
  'draftsWaiting',
  'bankWrote',
] as const;

export type NoticeKind = (typeof noticeKinds)[number];

export const noticeChannels = ['system', 'inApp'] as const;
export type NoticeChannel = (typeof noticeChannels)[number];

export interface NoticeEntry {
  key: NoticeKind;
  labelKey: TranslationKey;
  hintKey: TranslationKey;
  scheduled: boolean;
  daysKey?: TranslationKey;
}

export const noticeList: NoticeEntry[] = [
  {
    key: 'budgetNear',
    labelKey: 'notifications.budgetNear',
    hintKey: 'notifications.budgetNearHint',
    scheduled: false,
  },
  {
    key: 'budgetOver',
    labelKey: 'notifications.budgetOver',
    hintKey: 'notifications.budgetOverHint',
    scheduled: false,
  },
  {
    key: 'recurringDue',
    labelKey: 'notifications.recurringDue',
    hintKey: 'notifications.recurringDueHint',
    scheduled: true,
    daysKey: 'notifications.daysBefore',
  },
  {
    key: 'draftsWaiting',
    labelKey: 'notifications.draftsWaiting',
    hintKey: 'notifications.draftsWaitingHint',
    scheduled: true,
  },
  {
    key: 'bankWrote',
    labelKey: 'notifications.bankWrote',
    hintKey: 'notifications.bankWroteHint',
    scheduled: false,
  },
  {
    key: 'vaultExpiry',
    labelKey: 'notifications.vaultExpiry',
    hintKey: 'notifications.vaultExpiryHint',
    scheduled: true,
    daysKey: 'notifications.daysBefore',
  },
];

export type NoticePrefs = Record<NoticeKind, Record<NoticeChannel, boolean>>;

export const allowedByDefault = (): NoticePrefs =>
  Object.fromEntries(
    noticeKinds.map((kind) => [kind, { system: true, inApp: true }]),
  ) as NoticePrefs;

export const readPrefs = (stored: string | null): NoticePrefs => {
  const prefs = allowedByDefault();
  if (!stored) return prefs;

  try {
    const parsed = JSON.parse(stored) as Partial<
      Record<NoticeKind, Partial<Record<NoticeChannel, boolean>>>
    >;

    for (const kind of noticeKinds) {
      for (const channel of noticeChannels) {
        const value = parsed[kind]?.[channel];
        if (typeof value === 'boolean') prefs[kind][channel] = value;
      }
    }
  } catch {
    return prefs;
  }

  return prefs;
};

export const withChannel = (
  prefs: NoticePrefs,
  kind: NoticeKind,
  channel: NoticeChannel,
  value: boolean,
): NoticePrefs => ({
  ...prefs,
  [kind]: { ...prefs[kind], [channel]: value },
});

export const wanted = (
  prefs: NoticePrefs,
  kind: NoticeKind,
  channel: NoticeChannel,
): boolean => prefs[kind][channel];
