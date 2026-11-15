import { onTableChange } from '@/lib/db/changes';
import { useEffect, useMemo, useState } from 'react';

import { watchKey, watchedTables } from '@/lib/db/watch-key';

interface Runnable<T> {
  then: (
    resolve: (rows: T) => void,
    reject?: (failure: unknown) => void,
  ) => unknown;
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
  { enabled = true, seed }: { enabled?: boolean; seed?: T } = {},
): LiveResult<T> => {
  const [data, setData] = useState<T | undefined>(seed);
  const [error, setError] = useState<Error>();

  const key = watchKey(tables);
  const watched = useMemo(() => watchedTables(key), [key]);

  useEffect(() => {
    if (!enabled) return;

    let live = true;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const run = () => {
      build().then(
        (rows) => {
          if (!live) return;

          setError(undefined);
          setData(rows);
        },
        (failure: unknown) => {
          if (!live) return;

          setError(failure instanceof Error ? failure : new Error('failed'));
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

    const stop = onTableChange((tables) => {
      if ([...tables].some((table) => watched.has(table))) schedule();
    });

    return () => {
      live = false;
      if (timer !== null) clearTimeout(timer);

      stop();
      setError(undefined);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [watched, enabled, ...deps]);

  return { data, error };
};
