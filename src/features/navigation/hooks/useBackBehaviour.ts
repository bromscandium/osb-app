import { router } from 'expo-router';
import { useEffect, useRef } from 'react';

import { backOutcome } from '../domain/leaving';
import { holdBase } from '../domain/back-stack';
import { leaveApp } from './useSystemBack';

export interface BackNavigation {
  closeDrawer?: () => void;
  openDrawer?: () => void;
  addListener?: (event: string, handler: () => void) => () => void;
}

export const useBackBehaviour = (
  navigation: BackNavigation,
  drawerOpen: boolean,
): void => {
  const open = useRef(drawerOpen);

  useEffect(() => {
    open.current = drawerOpen;
  }, [drawerOpen]);

  useEffect(() => {
    const press = () => {
      const outcome = backOutcome({
        drawerOpen: open.current,
        canPop: router.canDismiss(),
      });

      if (outcome === 'goHome') {
        router.dismissTo('/');

        return true;
      }

      if (outcome === 'leave') {
        leaveApp();

        return true;
      }

      if (outcome === 'openDrawer') {
        navigation.openDrawer?.();

        return true;
      }

      return false;
    };

    return holdBase(press);
  }, [navigation]);
};
