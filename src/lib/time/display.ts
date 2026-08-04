export const clockFormats = ['system', 'h12', 'h24'] as const;
export type ClockFormat = (typeof clockFormats)[number];

export const SYSTEM_TIME_ZONE = 'system';

export const deviceTimeZone = (): string => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return 'UTC';
  }
};

export const availableTimeZones = (): string[] => {
  const supported = (
    Intl as unknown as { supportedValuesOf?: (key: string) => string[] }
  ).supportedValuesOf;

  try {
    return supported ? supported('timeZone') : [deviceTimeZone()];
  } catch {
    return [deviceTimeZone()];
  }
};

export interface TimePreferences {
  clock: ClockFormat;
  timeZone: string;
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

export const formatTime = (
  value: Date,
  locale: string,
  preferences: TimePreferences,
): string =>
  new Intl.DateTimeFormat(locale, timeOptions(preferences)).format(value);
