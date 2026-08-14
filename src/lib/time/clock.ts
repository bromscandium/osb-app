export const NOON = 12;

export interface ClockParts {
  hour: number;
  afternoon: boolean;
}

export const toTwelve = (hour: number): ClockParts => ({
  hour: hour % NOON === 0 ? NOON : hour % NOON,
  afternoon: hour >= NOON,
});

export const fromTwelve = (parts: ClockParts): number => {
  const whole = parts.hour % NOON;

  return parts.afternoon ? whole + NOON : whole;
};

export const usesTwelve = (locale: string, chosen?: boolean): boolean => {
  if (chosen !== undefined) return chosen;

  try {
    return (
      new Intl.DateTimeFormat(locale, { hour: 'numeric' }).resolvedOptions()
        .hourCycle === 'h12'
    );
  } catch {
    return false;
  }
};
