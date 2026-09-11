import { router } from 'expo-router';
import { useEffect, useRef } from 'react';

import { backOutcome } from '../domain/leaving';
import { holdBase } from '../domain/back-stack';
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

  useEffect(() => {
    held.current = { state, navigation, folders };
  });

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

        if (outcome === 'pop') return false;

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
