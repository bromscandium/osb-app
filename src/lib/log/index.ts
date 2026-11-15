import type { Micros } from '@/lib/money';

export const logLevels = ['debug', 'info', 'warn', 'error'] as const;
export type LogLevel = (typeof logLevels)[number];

export const logNamespaces = [
  'app',
  'bg',
  'bank',
  'db',
  'import',
  'notify',
  'perf',
  'ui',
] as const;
export type LogNamespace = (typeof logNamespaces)[number];

type FieldValue = string | number | boolean;

export type LogFields<F> = {
  [K in keyof F]: F[K] extends Micros
    ? never
    : F[K] extends FieldValue
      ? F[K]
      : never;
};

export interface LogEntry {
  at: string;
  level: LogLevel;
  namespace: LogNamespace;
  event: string;
  fields: Readonly<Record<string, FieldValue>>;
}

export const RING_SIZE = 500;
export const FILE_CAP_BYTES = 256 * 1024;

const SCRUBBERS: readonly (readonly [RegExp, string])[] = [
  [/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, '[email]'],
  [/\b[A-Z]{2}\d{2}[A-Z0-9]{10,30}\b/g, '[iban]'],
  [
    /\b(?=[A-Za-z0-9_-]*\d)(?=[A-Za-z0-9_-]*[A-Za-z])[A-Za-z0-9_-]{24,}\b/g,
    '[token]',
  ],
  [/\d[\d -]{6,}\d/g, '[digits]'],
];

export const scrub = (text: string): string =>
  SCRUBBERS.reduce(
    (current, [pattern, replacement]) => current.replace(pattern, replacement),
    text,
  );

const valueText = (value: FieldValue): string => {
  const text = scrub(String(value)).replace(/[\r\n]+/g, ' ');

  return /[\s="]/.test(text) ? JSON.stringify(text) : text;
};

export const formatEntry = (entry: LogEntry): string =>
  [
    entry.at,
    entry.level.toUpperCase().padEnd(5),
    entry.namespace,
    scrub(entry.event),
    ...Object.entries(entry.fields).map(
      ([key, value]) => `${key}=${valueText(value)}`,
    ),
  ].join(' ');

export interface Ring {
  push: (line: string) => void;
  drain: () => string[];
  size: () => number;
}

export const createRing = (capacity: number = RING_SIZE): Ring => {
  let lines: string[] = [];

  return {
    push: (line) => {
      lines.push(line);
      if (lines.length > capacity) lines = lines.slice(lines.length - capacity);
    },
    drain: () => {
      const taken = lines;
      lines = [];

      return taken;
    },
    size: () => lines.length,
  };
};

export const shouldRotate = (
  currentBytes: number,
  incomingBytes: number,
  cap: number = FILE_CAP_BYTES,
): boolean => currentBytes > 0 && currentBytes + incomingBytes > cap;

export const byteLength = (text: string): number =>
  new TextEncoder().encode(text).length;

type Mirror = (level: LogLevel, line: string) => void;

const ring = createRing();
let mirror: Mirror | null = null;

export const setLogMirror = (next: Mirror | null): void => {
  mirror = next;
};

export const drainLog = (): string[] => ring.drain();

const write = (
  level: LogLevel,
  namespace: LogNamespace,
  event: string,
  fields: Readonly<Record<string, FieldValue>>,
): void => {
  const line = formatEntry({
    at: new Date().toISOString(),
    level,
    namespace,
    event,
    fields,
  });

  ring.push(line);
  mirror?.(level, line);
};

type Emit = <F extends Record<string, unknown> = Record<never, never>>(
  event: string,
  fields?: F & LogFields<F>,
) => void;

export type Logger = Record<LogLevel, Emit>;

export const logger = (namespace: LogNamespace): Logger => {
  const at =
    (level: LogLevel): Emit =>
    (event, fields) =>
      write(level, namespace, event, fields ?? {});

  return {
    debug: at('debug'),
    info: at('info'),
    warn: at('warn'),
    error: at('error'),
  };
};

export const errorName = (failure: unknown): string =>
  failure instanceof Error ? failure.name : typeof failure;

export const newRunId = (): string =>
  Math.floor(Math.random() * 0xffffff)
    .toString(16)
    .padStart(6, '0');
