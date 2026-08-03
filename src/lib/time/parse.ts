const ZONELESS_DATETIME =
  /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,3}))?$/;

export const toIsoUtc = (date: Date): string => date.toISOString();

export const nowIso = (): string => new Date().toISOString();

// Zoneless timestamps are interpreted as device-local, not UTC. Treating them
// as UTC would shift every imported transaction by the offset.
export const parseFlexibleDate = (input: string): Date | null => {
  const trimmed = input.trim();

  const zoneless = ZONELESS_DATETIME.exec(trimmed);
  if (zoneless) {
    const [, year, month, day, hour, minute, second, millis] = zoneless;
    return new Date(
      Number(year),
      Number(month) - 1,
      Number(day),
      Number(hour),
      Number(minute),
      Number(second),
      millis ? Number(millis.padEnd(3, '0')) : 0,
    );
  }

  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

export const normaliseToIso = (input: string): string | null => {
  const parsed = parseFlexibleDate(input);
  return parsed ? toIsoUtc(parsed) : null;
};
