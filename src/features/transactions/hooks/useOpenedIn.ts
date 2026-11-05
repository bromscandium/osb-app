import { useEffect, useRef, useState } from 'react';

import { logger } from '@/lib/log';

const log = logger('perf');

export const useOpenedIn = (screen: string, ready: boolean): void => {
  const [opened] = useState(() => performance.now());
  const told = useRef(false);

  useEffect(() => {
    if (!ready || told.current) return;

    told.current = true;
    log.debug('opened', {
      screen,
      durationMs: Math.round(performance.now() - opened),
    });
  }, [ready, screen, opened]);
};
