const UNITS = ['B', 'KB', 'MB', 'GB'] as const;
const STEP = 1024;

/**
 * A size a person can read. A backup shown as 41943040 tells you nothing about
 * whether it is worth keeping.
 */
export const formatBytes = (bytes: number, locale?: string): string => {
  const size = Math.max(0, bytes);

  let unit = 0;
  let value = size;

  while (value >= STEP && unit < UNITS.length - 1) {
    value /= STEP;
    unit += 1;
  }

  const digits = unit === 0 || value >= 100 ? 0 : 1;

  return `${new Intl.NumberFormat(locale, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value)} ${UNITS[unit]}`;
};
