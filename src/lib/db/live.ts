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

    let missed = false;

    const schedule = () => {
      if (timer !== null) {
        missed = true;
        return;
      }

      run();

      timer = setTimeout(() => {
        timer = null;

        if (live && missed) {
          missed = false;
          schedule();
        }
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
