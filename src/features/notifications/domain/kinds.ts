import type { TranslationKey } from '@/lib/i18n/keys';

export const noticeKinds = [
  'budgetNear',
  'budgetOver',
  'recurringDue',
  'draftsWaiting',
  'dailyDigest',
] as const;

export type NoticeKind = (typeof noticeKinds)[number];

export const noticeChannels = ['system', 'inApp'] as const;
export type NoticeChannel = (typeof noticeChannels)[number];

export interface NoticeEntry {
  key: NoticeKind;
  labelKey: TranslationKey;
  scheduled: boolean;
}

export const noticeList: NoticeEntry[] = [
  {
    key: 'budgetNear',
    labelKey: 'notifications.budgetNear',
    scheduled: false,
  },
  {
    key: 'budgetOver',
    labelKey: 'notifications.budgetOver',
    scheduled: false,
  },
  {
    key: 'recurringDue',
    labelKey: 'notifications.recurringDue',
    scheduled: true,
  },
  {
    key: 'draftsWaiting',
    labelKey: 'notifications.draftsWaiting',
    scheduled: true,
  },
  {
    key: 'dailyDigest',
    labelKey: 'notifications.dailyDigest',
    scheduled: true,
  },
];

export type NoticePrefs = Record<NoticeKind, Record<NoticeChannel, boolean>>;

const OFF_BY_DEFAULT: readonly NoticeKind[] = ['dailyDigest'];

export const allowedByDefault = (): NoticePrefs =>
  Object.fromEntries(
    noticeKinds.map((kind) => {
      const on = !OFF_BY_DEFAULT.includes(kind);

      return [kind, { system: on, inApp: on }];
    }),
  ) as NoticePrefs;

type StoredPrefs = Partial<
  Record<NoticeKind, Partial<Record<NoticeChannel, boolean>>>
>;

const overlay = (prefs: NoticePrefs, parsed: StoredPrefs): void => {
  for (const kind of noticeKinds) {
    for (const channel of noticeChannels) {
      const value = parsed[kind]?.[channel];
      if (typeof value === 'boolean') prefs[kind][channel] = value;
    }
  }
};

export const readPrefs = (stored: string | null): NoticePrefs => {
  const prefs = allowedByDefault();
  if (!stored) return prefs;

  try {
    const parsed = JSON.parse(stored) as StoredPrefs;

    overlay(prefs, parsed);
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
