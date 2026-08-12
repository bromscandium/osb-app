import { useEffect, useState } from 'react';

export const useDebounced = <T>(value: T, delayMs = 200): T => {
  const [settled, setSettled] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), delayMs);

    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return settled;
};
