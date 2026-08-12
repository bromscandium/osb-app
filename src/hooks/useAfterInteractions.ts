import { useEffect, useState } from 'react';

const IDLE_BUDGET_MS = 500;

export const useAfterInteractions = (): boolean => {
  const [settled, setSettled] = useState(false);

  useEffect(() => {
    let live = true;

    const handle = requestIdleCallback(
      () => {
        if (live) setSettled(true);
      },
      { timeout: IDLE_BUDGET_MS },
    );

    return () => {
      live = false;
      cancelIdleCallback(handle);
    };
  }, []);

  return settled;
};
