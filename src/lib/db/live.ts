import { is } from 'drizzle-orm';
import { SQL } from 'drizzle-orm/sql';
import {
  getTableConfig,
  getViewConfig,
  SQLiteTable,
  SQLiteView,
} from 'drizzle-orm/sqlite-core';
import { Subquery } from 'drizzle-orm/subquery';
import { useEffect, useState } from 'react';

import { onTableChange } from './changes';

type LiveQuery<T> = PromiseLike<T>;

const tableOf = (query: unknown): unknown =>
  (query as { config?: { table?: unknown } }).config?.table;

export interface LiveResult<T> {
  data: T;
  error: Error | undefined;
  updatedAt: Date | undefined;
}

const COALESCE_MS = 150;

const nameOf = (entity: unknown): string | null => {
  if (is(entity, Subquery) || is(entity, SQL)) return null;
  if (is(entity, SQLiteTable)) return getTableConfig(entity).name;
  if (is(entity, SQLiteView)) return getViewConfig(entity).name;

  return null;
};

/**
 * drizzle-orm ships useLiveQuery for expo-sqlite only, built on a change
 * listener op-sqlite does not have. This is the same hook over op-sqlite's
 * update hook, which fires once per row, so the re-runs are coalesced the
 * way useLiveData already coalesces them.
 */
export const useLiveQuery = <T>(
  query: LiveQuery<T>,
  deps: readonly unknown[] = [],
): LiveResult<T | []> => {
  const [data, setData] = useState<T | []>([]);
  const [error, setError] = useState<Error>();
  const [updatedAt, setUpdatedAt] = useState<Date>();

  useEffect(() => {
    let live = true;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const run = () => {
      void query.then(
        (rows) => {
          if (!live) return;

          setData(rows);
          setUpdatedAt(new Date());
        },
        (failure: unknown) => {
          if (live) {
            setError(failure instanceof Error ? failure : new Error('failed'));
          }
        },
      );
    };

    const schedule = () => {
      if (timer !== null) return;

      timer = setTimeout(() => {
        timer = null;
        if (live) run();
      }, COALESCE_MS);
    };

    run();

    const watched = nameOf(tableOf(query));

    const stop =
      watched === null
        ? null
        : onTableChange((table) => {
            if (table === watched) schedule();
          });

    return () => {
      live = false;
      if (timer !== null) clearTimeout(timer);

      stop?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return { data, error, updatedAt };
};
