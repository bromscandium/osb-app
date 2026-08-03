const LEGACY_DATETIME =
  /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,3}))?$/;

export const toIsoUtc = (date: Date): string => date.toISOString();

export const nowIso = (): string => new Date().toISOString();

// Bluecoins writes local time without a zone, in two shapes:
// 'yyyy-MM-dd HH:mm:ss.SSS' and 'yyyy-MM-dd HH:mm:ss'. Both appear in real
// exports, so both are accepted and interpreted as device-local.
export const parseFlexibleDate = (input: string): Date | null => {
  const trimmed = input.trim();

  const legacy = LEGACY_DATETIME.exec(trimmed);
  if (legacy) {
    const [, year, month, day, hour, minute, second, millis] = legacy;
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
