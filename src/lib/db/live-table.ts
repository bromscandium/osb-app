import { is } from 'drizzle-orm';
import { SQL } from 'drizzle-orm/sql';
import {
  getTableConfig,
  getViewConfig,
  SQLiteTable,
  SQLiteView,
} from 'drizzle-orm/sqlite-core';
import { Subquery } from 'drizzle-orm/subquery';

const tableOf = (query: unknown): unknown =>
  (query as { config?: { table?: unknown } }).config?.table;

const nameOf = (entity: unknown): string | null => {
  if (is(entity, Subquery) || is(entity, SQL)) return null;
  if (is(entity, SQLiteTable)) return getTableConfig(entity).name;
  if (is(entity, SQLiteView)) return getViewConfig(entity).name;

  return null;
};

export const watchedTable = (query: unknown): string | null =>
  nameOf(tableOf(query));
