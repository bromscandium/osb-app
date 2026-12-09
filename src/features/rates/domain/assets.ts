export const assetKinds = ['fiat', 'crypto', 'metal'] as const;
export type AssetKind = (typeof assetKinds)[number];

export interface CryptoAsset {
  id: string;
  code: string;
  name: string;
}

export const TRACKED_CRYPTO: CryptoAsset[] = [
  { id: 'bitcoin', code: 'BTC', name: 'Bitcoin' },
  { id: 'ethereum', code: 'ETH', name: 'Ethereum' },
  { id: 'tether', code: 'USDT', name: 'Tether' },
  { id: 'solana', code: 'SOL', name: 'Solana' },
  { id: 'ripple', code: 'XRP', name: 'XRP' },
  { id: 'cardano', code: 'ADA', name: 'Cardano' },
  { id: 'dogecoin', code: 'DOGE', name: 'Dogecoin' },
  { id: 'polkadot', code: 'DOT', name: 'Polkadot' },
  { id: 'litecoin', code: 'LTC', name: 'Litecoin' },
  { id: 'monero', code: 'XMR', name: 'Monero' },
];

export const METALS: { code: string; name: string }[] = [
  { code: 'XAU', name: 'Gold' },
  { code: 'XAG', name: 'Silver' },
  { code: 'XPT', name: 'Platinum' },
  { code: 'XPD', name: 'Palladium' },
];

const CRYPTO_ENDPOINT = 'https://api.coingecko.com/api/v3/simple/price';

export const fetchCryptoRates = async (
  base: string,
  key: string | null = null,
): Promise<Record<string, number>> => {
  const ids = TRACKED_CRYPTO.map((asset) => asset.id).join(',');
  const response = await fetch(
    `${CRYPTO_ENDPOINT}?ids=${ids}&vs_currencies=${base.toLowerCase()}`,
    key ? { headers: { 'x-cg-demo-api-key': key } } : undefined,
  );

  if (!response.ok) throw new Error(`Crypto rates unavailable`);

  const payload = (await response.json()) as Record<
    string,
    Record<string, number>
  >;

  const rates: Record<string, number> = {};
  for (const asset of TRACKED_CRYPTO) {
    const price = payload[asset.id]?.[base.toLowerCase()];
    if (typeof price === 'number' && price > 0) rates[asset.code] = 1 / price;
  }

  return rates;
};

const CRYPTO_CODES = new Set(TRACKED_CRYPTO.map((asset) => asset.code));
const METAL_CODES = new Set(METALS.map((metal) => metal.code));

export const kindOf = (code: string): AssetKind => {
  if (CRYPTO_CODES.has(code)) return 'crypto';
  if (METAL_CODES.has(code)) return 'metal';

  return 'fiat';
};
