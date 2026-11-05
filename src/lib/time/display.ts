import { IANA_TIME_ZONES } from '@/lib/time/zones';

export const clockFormats = ['system', 'h12', 'h24'] as const;
export type ClockFormat = (typeof clockFormats)[number];

export const SYSTEM_TIME_ZONE = 'system';

export const dateFormats = ['system', 'dmy', 'mdy', 'ymd', 'long'] as const;
export type DateFormat = (typeof dateFormats)[number];

export const deviceTimeZone = (): string => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return 'UTC';
  }
};

export const availableTimeZones = (): string[] => {
  const device = deviceTimeZone();
  const known = IANA_TIME_ZONES.includes(device)
    ? IANA_TIME_ZONES
    : [device, ...IANA_TIME_ZONES];

  return [...known];
};

export interface TimePreferences {
  clock: ClockFormat;
  timeZone: string;
  dateFormat?: DateFormat;
}

const hourCycle = (clock?: ClockFormat): boolean | undefined => {
  if (clock === 'h12') return true;
  if (clock === 'h24') return false;

  return undefined;
};

export const timeOptions = (
  preferences: TimePreferences,
): Intl.DateTimeFormatOptions => ({
  hour: '2-digit',
  minute: '2-digit',
  hour12: hourCycle(preferences.clock),
  timeZone:
    preferences.timeZone === SYSTEM_TIME_ZONE
      ? undefined
      : preferences.timeZone,
});

type DateField = 'day' | 'month' | 'year';

const FIELD_ORDER = new Map<DateFormat | undefined, readonly DateField[]>([
  ['dmy', ['day', 'month', 'year']],
  ['mdy', ['month', 'day', 'year']],
  ['ymd', ['year', 'month', 'day']],
]);

const FIELD_OPTIONS: Record<DateField, Intl.DateTimeFormatOptions> = {
  day: { day: '2-digit' },
  month: { month: '2-digit' },
  year: { year: 'numeric' },
};

const zoneOf = (preferences: TimePreferences): string | undefined =>
  preferences.timeZone === SYSTEM_TIME_ZONE ? undefined : preferences.timeZone;

const separatorIn = (text: string): string =>
  /\d\D+\d/.exec(text)?.[0].replace(/\d/g, '').trim() || '.';

// Stryker disable next-line StringLiteral: en-US prints bare digits in Bun; the strip guards against direction marks from the device ICU
const digitsOf = (text: string): string => text.replace(/\D/g, '');

const ordered = (
  value: Date,
  shown: string,
  order: readonly DateField[],
  timeZone: string | undefined,
): string =>
  order
    .map((field) =>
      digitsOf(
        new Intl.DateTimeFormat('en-US', {
          ...FIELD_OPTIONS[field],
          timeZone,
        }).format(value),
      ),
    )
    .join(separatorIn(shown));

export const formatDate = (
  value: Date,
  locale: string,
  preferences: TimePreferences,
): string => {
  const timeZone = zoneOf(preferences);
  const order = FIELD_ORDER.get(preferences.dateFormat);
  if (order) {
    return ordered(
      value,
      new Intl.DateTimeFormat(locale).format(value),
      order,
      timeZone,
    );
  }
  return new Intl.DateTimeFormat(locale, {
    dateStyle: preferences.dateFormat === 'long' ? 'full' : 'medium',
    timeZone,
  }).format(value);
};

export const formatTime = (
  value: Date,
  locale: string,
  preferences: TimePreferences,
): string =>
  new Intl.DateTimeFormat(locale, timeOptions(preferences)).format(value);

export const zoneClock = (
  zone: string,
  locale: string,
  at: Date,
  clock?: ClockFormat,
): string | null => {
  try {
    return new Intl.DateTimeFormat(locale, {
      hour: '2-digit',
      minute: '2-digit',
      hour12: hourCycle(clock),
      timeZone: zone === SYSTEM_TIME_ZONE ? undefined : zone,
    }).format(at);
  } catch {
    return null;
  }
};
