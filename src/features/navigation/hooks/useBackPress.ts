import { useEffect, useRef } from 'react';

import { pushBack, type BackPress } from '../domain/back-stack';

export const useBackPress = (press: BackPress, on = true): void => {
  const held = useRef(press);

  useEffect(() => {
    held.current = press;
  });

  useEffect(() => {
    if (!on) return;

    return pushBack(() => held.current());
  }, [on]);
};
