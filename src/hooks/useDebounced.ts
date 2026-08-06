import { useEffect, useState } from 'react';

/**
 * The value as it settles rather than as it is typed. Filtering a ledger on
 * every keystroke does the whole pass again for a query the user has not
 * finished writing.
 */
export const useDebounced = <T>(value: T, delayMs = 200): T => {
  const [settled, setSettled] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), delayMs);

    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return settled;
};
