import { router, usePathname } from 'expo-router';
import { useEffect, useRef } from 'react';

import { backOutcome } from '../domain/leaving';
import { backDepth, holdBase, onBackStackChange } from '../domain/back-stack';
import { listenToBackGesture } from '@modules/osb-back';
import { leaveApp } from './useSystemBack';

export interface NodeState {
  routeNames: string[];
  index: number;
}

export interface NodeNavigation {
  jumpTo: (name: string) => void;
}

export const useNodeBack = (
  state: NodeState,
  navigation: NodeNavigation,
  folders: readonly string[],
): void => {
  const held = useRef({ state, navigation, folders });
  const path = usePathname();
  const here = state.routeNames[state.index] ?? '';
  const home = folders[0] ?? 'index';

  useEffect(() => {
    held.current = { state, navigation, folders };
  });

  useEffect(() => {
    const decide = () =>
      listenToBackGesture(
        here !== home || router.canDismiss() || backDepth() > 0,
      );

    decide();

    return onBackStackChange(decide);
  }, [here, home, path]);

  useEffect(
    () =>
      holdBase(() => {
        const { state: where, navigation: go, folders: known } = held.current;
        const here = where.routeNames[where.index] ?? '';
        const home = known[0] ?? 'index';

        const outcome = backOutcome({
          canPop: router.canDismiss(),
          atHome: here === home,
        });

        if (outcome === 'pop') {
          router.dismiss();

          return true;
        }

        if (outcome === 'goHome') {
          go.jumpTo(home);

          return true;
        }

        leaveApp();

        return true;
      }),
    [],
  );
};
