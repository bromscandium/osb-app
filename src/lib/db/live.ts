import { useEffect, useState } from 'react';

import { onTableChange } from './changes';
import {
  queryKey,
  rememberedRows,
  rememberRows,
  watchedTable,
} from './live-table';

type LiveQuery<T> = PromiseLike<T>;

export interface LiveResult<T> {
  data: T;
  ready: boolean;
  error: Error | undefined;
}

const COALESCE_MS = 150;

export const useLiveQuery = <T>(query: LiveQuery<T>): LiveResult<T | []> => {
  const [key] = useState(() => queryKey(query));
  const [data, setData] = useState<T | []>(
    () => (rememberedRows(key) as T | undefined) ?? [],
  );
  const [ready, setReady] = useState(() => rememberedRows(key) !== undefined);
  const [error, setError] = useState<Error>();

  useEffect(() => {
    let live = true;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const run = () => {
      void query.then(
        (rows) => {
          if (!live) return;

          rememberRows(key, rows);
          setData(rows);
          setReady(true);
        },
        (failure: unknown) => {
          if (live) {
            setError(failure instanceof Error ? failure : new Error('failed'));
            setReady(true);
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

    const watched = watchedTable(query);

    const stop =
      watched === null
        ? null
        : onTableChange((tables) => {
            if (tables.has(watched)) schedule();
          });

    return () => {
      live = false;
      if (timer !== null) clearTimeout(timer);

      stop?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { data, ready, error };
};
