export interface RateTable {
  base: string;
  fetchedAt: string;
  rates: Record<string, number>;
}

const ENDPOINT = 'https://open.er-api.com/v6/latest';

interface Payload {
  result?: string;
  base_code?: string;
  rates?: Record<string, number>;
}

export const fetchRates = async (base: string): Promise<RateTable> => {
  const response = await fetch(`${ENDPOINT}/${encodeURIComponent(base)}`);
  if (!response.ok) throw new Error(`Rates unavailable (${response.status})`);

  const payload = (await response.json()) as Payload;
  if (payload.result === 'error' || !payload.rates) {
    throw new Error('Rates unavailable');
  }

  return {
    base: base.trim().toUpperCase(),
    fetchedAt: new Date().toISOString(),
    rates: payload.rates,
  };
};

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
