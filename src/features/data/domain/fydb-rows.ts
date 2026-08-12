import { isActive } from './fydb-mapping';

export interface FydbRow {
  deletedTransaction: number | null;
  status: number | null;
}

const VOID = 3;

/**
 * Bluecoins keeps what it has thrown away. A deleted row stays behind under a
 * flag, and a voided one keeps its place with status three; neither counts
 * towards a balance, and importing the voided ones alone put an account a
 * hundred euro out.
 */
export const isImportable = (row: FydbRow): boolean =>
  isActive(row.deletedTransaction) && row.status !== VOID;
