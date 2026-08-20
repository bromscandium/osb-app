import { IANA_TIME_ZONES } from '@/lib/time/zones';

export const clockFormats = ['system', 'h12', 'h24'] as const;
export type ClockFormat = (typeof clockFormats)[number];

export const SYSTEM_TIME_ZONE = 'system';

export const dateFormats = ['system', 'dmy', 'mdy', 'ymd', 'long'] as const;
export type DateFormat = (typeof dateFormats)[number];

const DATE_OPTIONS: Record<DateFormat, Intl.DateTimeFormatOptions> = {
  system: { dateStyle: 'medium' },
  dmy: { day: '2-digit', month: '2-digit', year: 'numeric' },
  mdy: { month: '2-digit', day: '2-digit', year: 'numeric' },
  ymd: { year: 'numeric', month: '2-digit', day: '2-digit' },
  long: { dateStyle: 'full' },
};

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

const hourCycle = (clock: ClockFormat): boolean | undefined => {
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

export const formatDate = (
  value: Date,
  locale: string,
  preferences: TimePreferences,
): string =>
  new Intl.DateTimeFormat(locale, {
    ...DATE_OPTIONS[preferences.dateFormat ?? 'system'],
    timeZone:
      preferences.timeZone === SYSTEM_TIME_ZONE
        ? undefined
        : preferences.timeZone,
  }).format(value);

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
  clock: ClockFormat = 'system',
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
