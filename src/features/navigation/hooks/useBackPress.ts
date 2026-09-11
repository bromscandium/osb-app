import { useEffect, useRef } from 'react';

import { pushBack, type BackGuard, type BackPress } from '../domain/back-stack';

export const useBackPress = (
  press: BackPress,
  guards: BackGuard | null = null,
  on = true,
): void => {
  const held = useRef(press);
  const guard = useRef(guards);

  useEffect(() => {
    held.current = press;
    guard.current = guards;
  });

  useEffect(() => {
    if (!on) return;

    return pushBack(
      () => held.current(),
      () => guard.current?.() ?? false,
    );
  }, [on]);
};
