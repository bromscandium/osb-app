import { router } from 'expo-router';
import { useEffect, useRef } from 'react';

import { backOutcome } from '../domain/leaving';
import { pushBack } from '../domain/back-stack';
import { armExit, leaveApp } from './useSystemBack';

export interface BackNavigation {
  closeDrawer?: () => void;
  openDrawer?: () => void;
  navigate?: (name: string) => void;
  addListener?: (event: string, handler: () => void) => () => void;
}

export const useBackBehaviour = (
  navigation: BackNavigation,
  drawerOpen: boolean,
): void => {
  const open = useRef(drawerOpen);

  useEffect(() => {
    open.current = drawerOpen;
    armExit(drawerOpen && !router.canGoBack());
  }, [drawerOpen]);

  useEffect(() => {
    const press = () => {
      const outcome = backOutcome({
        drawerOpen: open.current,
        canGoBack: router.canGoBack(),
      });

      if (outcome === 'goHome') {
        router.dismissAll();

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

    return pushBack(press, () => open.current || !router.canGoBack());
  }, [navigation]);
};
