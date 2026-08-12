import { addDatabaseChangeListener } from 'expo-sqlite';
import { useEffect, useMemo, useState } from 'react';

import { watchKey, watchedTables } from '@/lib/db/watch-key';

interface Runnable<T> {
  then: (resolve: (rows: T) => void) => unknown;
}

export interface LiveResult<T> {
  data: T | undefined;
  error: Error | undefined;
}

const COALESCE_MS = 150;

export const useLiveData = <T>(
  build: () => Runnable<T>,
  tables: readonly string[],
  deps: readonly unknown[] = [],
  enabled = true,
): LiveResult<T> => {
  const [data, setData] = useState<T>();
  const [error, setError] = useState<Error>();

  const key = watchKey(tables);
  const watched = useMemo(() => watchedTables(key), [key]);

  useEffect(() => {
    if (!enabled) return;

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
  }, [watched, enabled, ...deps]);

  return { data, error };
};
