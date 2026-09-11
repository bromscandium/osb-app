import { router } from 'expo-router';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';

import { useToast } from '@/components/overlays/Toast';
import { backOutcome } from '../domain/leaving';
import { pushBack } from '../domain/back-stack';

export interface BackNavigation {
  closeDrawer?: () => void;
  navigate?: (name: string) => void;
  addListener?: (event: string, handler: () => void) => () => void;
}

export const HOME_ROUTE = '(dashboard)';

export const useBackBehaviour = (
  navigation: BackNavigation,
  atHome = false,
): void => {
  const toast = useToast();
  const { t } = useTranslation();

  const open = useRef(false);
  const warnedAt = useRef<number | null>(null);
  const home = useRef(atHome);

  useEffect(() => {
    home.current = atHome;
  });

  useEffect(() => {
    const press = () => {
      if (!open.current && router.canGoBack()) return false;

      const outcome = backOutcome({
        drawerOpen: open.current,
        atHome: home.current,
        warnedAt: warnedAt.current,
        now: Date.now(),
      });

      if (outcome === 'closeDrawer') {
        navigation.closeDrawer?.();

        return true;
      }

      if (outcome === 'goHome') {
        warnedAt.current = null;
        navigation.navigate?.(HOME_ROUTE);

        return true;
      }

      if (outcome === 'warn') {
        warnedAt.current = Date.now();
        toast(t('common.leaveAgain'), 'info');

        return true;
      }

      return false;
    };

    const drop = pushBack(press, () => open.current || home.current);

    const opened = navigation.addListener?.('drawerOpen', () => {
      open.current = true;
    });

    const closed = navigation.addListener?.('drawerClose', () => {
      open.current = false;
      warnedAt.current = null;
    });

    return () => {
      drop();
      opened?.();
      closed?.();
    };
  }, [navigation, toast, t]);
};
