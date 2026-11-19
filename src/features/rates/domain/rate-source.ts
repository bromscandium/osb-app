export const RATE_CODE = /^[A-Z][A-Z0-9]{1,9}$/;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const RATE_FIELDS = ['rates', 'conversion_rates', 'data'] as const;

export const readRateMap = (
  payload: unknown,
): Record<string, number> | null => {
  if (!isRecord(payload)) return null;

  for (const field of RATE_FIELDS) {
    const held = payload[field];
    if (!isRecord(held)) continue;

    const rates = Object.fromEntries(
      Object.entries(held)
        .filter(
          ([code, rate]) =>
            RATE_CODE.test(code.toUpperCase()) &&
            typeof rate === 'number' &&
            Number.isFinite(rate) &&
            rate > 0,
        )
        .map(([code, rate]) => [code.toUpperCase(), rate as number]),
    );

    if (Object.keys(rates).length > 0) return rates;
  }

  return null;
};

export const sourceUrl = (template: string, base: string): string =>
  template.replaceAll('{base}', encodeURIComponent(base.toUpperCase()));

export const keptRates = (
  previous: { base: string; rates: Record<string, number> } | null,
  base: string,
  fresh: Record<string, number>,
): Record<string, number> =>
  previous && previous.base === base ? { ...previous.rates, ...fresh } : fresh;

const sourceBaseOf = (payload: unknown): string | null => {
  if (!isRecord(payload)) return null;

  const base = payload.base ?? payload.base_code;

  return typeof base === 'string' ? base.toUpperCase() : null;
};

export const ratesFor = (
  payload: unknown,
  base: string,
): Record<string, number> | null => {
  const map = readRateMap(payload);
  if (!map) return null;

  const from = sourceBaseOf(payload);
  const target = base.toUpperCase();
  const pivot = map[target];

  if (!from || from === target) return map;
  if (pivot === undefined) return null;

  return Object.fromEntries(
    Object.entries(map).map(([code, rate]) => [code, rate / pivot]),
  );
};

export const OWN_SOURCE_SLOTS = {
  fiat: 'rates.own.fiat',
  crypto: 'rates.own.crypto',
  metal: 'rates.own.metal',
} as const;

export type OwnSourceKind = keyof typeof OWN_SOURCE_SLOTS;

export const fetchOwnRates = async (
  template: string,
  base: string,
): Promise<Record<string, number>> => {
  const response = await fetch(sourceUrl(template, base));
  if (!response.ok)
    throw new Error(`Own rates unavailable (${response.status})`);

  const rates = ratesFor(await response.json(), base);
  if (!rates) throw new Error('Own rates unreadable');

  return rates;
};
