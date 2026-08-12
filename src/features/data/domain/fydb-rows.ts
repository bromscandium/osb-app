import { isActive } from './fydb-mapping';

export interface FydbRow {
  deletedTransaction: number | null;
  status: number | null;
}

const VOID = 3;

export const isImportable = (row: FydbRow): boolean =>
  isActive(row.deletedTransaction) && row.status !== VOID;
