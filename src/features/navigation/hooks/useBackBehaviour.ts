import { router } from 'expo-router';
import { useEffect, useRef } from 'react';

import { backOutcome } from '../domain/leaving';
import { pushBack } from '../domain/back-stack';
import { leaveApp } from './useSystemBack';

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
  }, [drawerOpen]);

  useEffect(() => {
    const press = () => {
      if (backOutcome({ drawerOpen: open.current }) === 'leave') {
        leaveApp();

        return true;
      }

      if (router.canGoBack()) return false;

      navigation.openDrawer?.();

      return true;
    };

    return pushBack(press, () => open.current || !router.canGoBack());
  }, [navigation]);
};
