import { currencies, db } from '@/lib/db';
import { METALS, TRACKED_CRYPTO } from './assets';

const NAMES = new Map<string, string>([
  ...TRACKED_CRYPTO.map(
    (asset) => [asset.code, asset.name] as [string, string],
  ),
  ...METALS.map((metal) => [metal.code, metal.name] as [string, string]),
]);

export const syncCurrencies = async (codes: string[]): Promise<void> => {
  if (codes.length === 0) return;

  await db
    .insert(currencies)
    .values(codes.map((code) => ({ code, name: NAMES.get(code) ?? code })))
    .onConflictDoNothing();
};
