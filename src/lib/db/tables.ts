import { getTableName, isTable, type Table } from 'drizzle-orm';

import * as schema from './schema';

export const erasableTables = (): string[] => {
  const exported: unknown[] = Object.values(schema);

  return exported
    .filter((value): value is Table => isTable(value))
    .map((table) => getTableName(table));
};
