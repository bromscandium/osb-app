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
 * Drizzle's own live query listens to the table a query selects FROM and no
 * other, so a balance derived from transactions never moved when one was
 * written. This takes the tables a query actually depends on and re-runs when
 * any of them changes.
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

    const run = () => {
      build().then((rows) => {
        if (live) setData(rows);
      });
    };

    run();

    const listener = addDatabaseChangeListener(({ tableName }) => {
      if (watched.has(tableName)) run();
    });

    return () => {
      live = false;
      listener.remove();
      setError(undefined);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [watched, ...deps]);

  return { data, error };
};
