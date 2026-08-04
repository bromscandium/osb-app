import { sql } from 'drizzle-orm';
import { integer, text } from 'drizzle-orm/sqlite-core';
import { newId } from '../../id';

export const primaryId = () =>
  text('id')
    .primaryKey()
    .$defaultFn(() => newId());

export const createdAt = () =>
  text('created_at')
    .notNull()
    .default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`);

export const boolean = (column: string) =>
  integer(column, { mode: 'boolean' }).notNull().default(false);

export const sortOrder = () => integer('sort_order').notNull().default(0);
