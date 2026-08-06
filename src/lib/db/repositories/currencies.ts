import { asc } from 'drizzle-orm';

import { currencies, db } from '@/lib/db';

export const currencyListQuery = db
  .select({ code: currencies.code, name: currencies.name })
  .from(currencies)
  .orderBy(asc(currencies.code));
