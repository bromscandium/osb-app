import { router } from 'expo-router';
import { useEffect, useRef } from 'react';
import { BackHandler, type NativeEventSubscription } from 'react-native';
import { useTranslation } from 'react-i18next';

import { useToast } from '@/components/overlays/Toast';
import { backOutcome } from '../domain/leaving';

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

  useEffect(() => {
    let subscription: NativeEventSubscription | null = null;

    const press = () => {
      if (!open.current && router.canGoBack()) return false;

      const outcome = backOutcome({
        drawerOpen: open.current,
        atHome,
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

    const attach = () => {
      subscription?.remove();
      subscription = BackHandler.addEventListener('hardwareBackPress', press);
    };

    attach();

    const opened = navigation.addListener?.('drawerOpen', () => {
      open.current = true;
      attach();
    });

    const closed = navigation.addListener?.('drawerClose', () => {
      open.current = false;
      warnedAt.current = null;
      attach();
    });

    return () => {
      subscription?.remove();
      opened?.();
      closed?.();
    };
  }, [navigation, atHome, toast, t]);
};
