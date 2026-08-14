import { useEffect, useRef, useState } from 'react';
import { BackHandler } from 'react-native';
import { useTranslation } from 'react-i18next';

import { useToast } from '@/components/overlays/Toast';
import { backOutcome } from '../domain/leaving';

export interface BackNavigation {
  openDrawer?: () => void;
  addListener?: (event: string, handler: () => void) => () => void;
}

export const useBackBehaviour = (navigation: BackNavigation): void => {
  const toast = useToast();
  const { t } = useTranslation();

  const [open, setOpen] = useState(false);
  const warnedAt = useRef<number | null>(null);

  useEffect(() => {
    const opened = navigation.addListener?.('drawerOpen', () => setOpen(true));
    const closed = navigation.addListener?.('drawerClose', () =>
      setOpen(false),
    );

    return () => {
      opened?.();
      closed?.();
    };
  }, [navigation]);

  useEffect(() => {
    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        const outcome = backOutcome({
          drawerOpen: open,
          warnedAt: warnedAt.current,
          now: Date.now(),
        });

        if (outcome === 'openDrawer') {
          warnedAt.current = null;
          navigation.openDrawer?.();
          return true;
        }

        if (outcome === 'warn') {
          warnedAt.current = Date.now();
          toast(t('common.leaveAgain'), 'info');
          return true;
        }

        return false;
      },
    );

    return () => subscription.remove();
  }, [navigation, open, toast, t]);
};
