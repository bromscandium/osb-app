import { addDatabaseChangeListener } from 'expo-sqlite';
import { useEffect, useMemo, useState } from 'react';

interface Runnable<T> {
  then: (resolve: (rows: T) => void) => unknown;
}

export interface LiveResult<T> {
  data: T | undefined;
  error: Error | undefined;
}

/**
 * A burst of writes is one change, not a thousand. An import writes every row
 * it reads, and re-running a two-thousand-row query per row starves the thread
 * that has to finish the import.
 */
const COALESCE_MS = 150;

/**
 * Drizzle's own live query listens to the table a query selects FROM and no
 * other, so a balance derived from transactions never moved when one was
 * written. This takes the tables a query actually depends on, and settles
 * before re-reading.
 */
export const useLiveData = <T>(
  build: () => Runnable<T>,
  tables: readonly string[],
  deps: readonly unknown[] = [],
): LiveResult<T> => {
  const [data, setData] = useState<T>();
  const [error, setError] = useState<Error>();

  const watched = useMemo(() => new Set(tables), [tables]);

  useEffect(() => {
    let live = true;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const run = () => {
      build().then((rows) => {
        if (live) setData(rows);
      });
    };

    const schedule = () => {
      if (timer !== null) clearTimeout(timer);

      timer = setTimeout(() => {
        timer = null;
        if (live) run();
      }, COALESCE_MS);
    };

    run();

    const listener = addDatabaseChangeListener(({ tableName }) => {
      if (watched.has(tableName)) schedule();
    });

    return () => {
      live = false;
      if (timer !== null) clearTimeout(timer);

      listener.remove();
      setError(undefined);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [watched, ...deps]);

  return { data, error };
};
