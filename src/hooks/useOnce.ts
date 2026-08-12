import { useCallback, useRef } from 'react';

const QUIET_MS = 700;

export const useOnce = (run: () => void): (() => void) => {
  const last = useRef(0);

  return useCallback(() => {
    const now = Date.now();
    if (now - last.current < QUIET_MS) return;

    last.current = now;
    run();
  }, [run]);
};
