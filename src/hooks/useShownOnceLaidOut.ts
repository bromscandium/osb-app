import { useEffect, useState } from 'react';

import { useLaidOutStore } from '@/store/laid-out';

const GIVE_UP_MS = 1500;

export const useShownOnceLaidOut = (): boolean => {
  const laidOut = useLaidOutStore((state) => state.laidOut);
  const [gaveUp, setGaveUp] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setGaveUp(true), GIVE_UP_MS);

    return () => clearTimeout(timer);
  }, []);

  return laidOut || gaveUp;
};
