import { localDay } from './day';

const ZONELESS_DATETIME =
  /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,3}))?$/;

export const toIsoUtc = (date: Date): string => date.toISOString();

export const nowIso = (): string => new Date().toISOString();

type Fields = [number, number, number, number, number, number];

const fieldsHold = (fields: Fields): boolean => {
  const [year, month, day, hour, minute, second] = fields;
  const probe = new Date(0);
  probe.setUTCFullYear(year, month - 1, day);
  probe.setUTCHours(hour, minute, second);
  const read = [
    probe.getUTCFullYear(),
    probe.getUTCMonth() + 1,
    probe.getUTCDate(),
    probe.getUTCHours(),
    probe.getUTCMinutes(),
    probe.getUTCSeconds(),
  ];
  return read.every((value, at) => value === fields[at]);
};

const localDate = (match: RegExpExecArray): Date | null => {
  const fields: Fields = [
    Number(match[1]),
    Number(match[2]),
    Number(match[3]),
    Number(match[4]),
    Number(match[5]),
    Number(match[6]),
  ];
  if (!fieldsHold(fields)) return null;
  const [year, month, day, hour, minute, second] = fields;
  const millis = match[7];
  const date = new Date(0);
  date.setFullYear(year, month - 1, day);
  date.setHours(
    hour,
    minute,
    second,
    millis ? Number(millis.padEnd(3, '0')) : 0,
  );
  return date;
};

export const parseFlexibleDate = (input: string): Date | null => {
  const trimmed = input.trim();

  const zoneless = ZONELESS_DATETIME.exec(trimmed);
  if (zoneless) return localDate(zoneless);

  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

export const normaliseToIso = (input: string): string | null => {
  const parsed = parseFlexibleDate(input);
  return parsed ? toIsoUtc(parsed) : null;
};

export const todayIso = (now: Date = new Date()): string => localDay(now);
