import { router } from 'expo-router';
import { useEffect, useRef } from 'react';

import { HOME_NODE } from '@/config/hub-config';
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
): void => {
  const held = useRef({ state, navigation });

  useEffect(() => {
    held.current = { state, navigation };
  });

  useEffect(
    () =>
      holdBase(() => {
        const { state: where, navigation: go } = held.current;

        const outcome = backOutcome({
          canPop: router.canDismiss(),
          atHome: where.routeNames[where.index] === HOME_NODE,
        });

        if (outcome === 'pop') return false;

        if (outcome === 'goHome') {
          go.jumpTo(HOME_NODE);

          return true;
        }

        leaveApp();

        return true;
      }),
    [],
  );
};
