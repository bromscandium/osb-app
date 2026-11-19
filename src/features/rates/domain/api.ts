import { ratesFor } from './rate-source';

export interface RateTable {
  base: string;
  fetchedAt: string;
  rates: Record<string, number>;
}

const ENDPOINT = 'https://open.er-api.com/v6/latest';

const KEYED = 'https://v6.exchangerate-api.com/v6';

const endpointFor = (base: string, key: string | null): string =>
  key
    ? `${KEYED}/${encodeURIComponent(key)}/latest/${encodeURIComponent(base)}`
    : `${ENDPOINT}/${encodeURIComponent(base)}`;

export const fetchRates = async (
  base: string,
  key: string | null = null,
): Promise<RateTable> => {
  const response = await fetch(endpointFor(base, key));
  if (!response.ok) throw new Error(`Rates unavailable (${response.status})`);

  const rates = ratesFor(await response.json(), base);
  if (!rates) throw new Error('Rates unavailable');

  return {
    base: base.trim().toUpperCase(),
    fetchedAt: new Date().toISOString(),
    rates,
  };
};

export const fetchRatesOrFree = (
  base: string,
  key: string | null,
): Promise<RateTable> =>
  fetchRates(base, key).catch((failure: unknown) => {
    if (!key) throw failure;

    return fetchRates(base);
  });

export const convert = (
  amount: number,
  from: string,
  to: string,
  table: RateTable | null,
): number | null => {
  if (from === to) return amount;
  if (!table) return null;

  const fromRate = from === table.base ? 1 : table.rates[from];
  const toRate = to === table.base ? 1 : table.rates[to];
  if (!fromRate || !toRate) return null;

  return (amount / fromRate) * toRate;
};

export const rateBetween = (
  from: string,
  to: string,
  table: RateTable | null,
): number => {
  const converted = convert(1, from, to, table);

  return converted !== null && converted > 0 ? converted : 1;
};
