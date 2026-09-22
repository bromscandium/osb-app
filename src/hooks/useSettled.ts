import { useEffect, useState } from 'react';

import { SCREEN_ANIMATION_MS } from '@/config/navigation';

export const useSettled = (): boolean => {
  const [settled, setSettled] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setSettled(true), SCREEN_ANIMATION_MS);

    return () => clearTimeout(timer);
  }, []);

  return settled;
};
