import { TrueSheet } from '@lodev09/react-native-true-sheet';
import { useEffect, useRef, useState } from 'react';
import {
  useWindowDimensions,
  View,
  type FlatList,
  type ScrollViewInstance,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { cn } from '@/lib/cn';
import { SPACE } from '@/config/spacing';
import {
  FreshScrollContext,
  SheetScrollContext,
} from '@/components/overlays/SheetScroll';
import { useTheme } from '@/lib/theme';
import { useLockUi } from '@/store/lock-ui';
import { pushBack } from '@/features/navigation/domain/back-stack';
import { logSheet } from '@/lib/log/ui';

interface Props {
  visible: boolean;
  onClose: () => void;
  children: React.ReactNode;
  className?: string;
}

const CORNER = 24;
const MAX_SHARE = 0.8;

export const Overlay = ({ visible, onClose, children, className }: Props) => {
  const sheet = useRef<TrueSheet>(null);
  const scroll = useRef<ScrollViewInstance | FlatList<unknown>>(null);
  const { height } = useWindowDimensions();
  const away = useLockUi((state) => state.locked);
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [mounted, setMounted] = useState(visible);
  const [shown, setShown] = useState(children);

  const open = visible && !away;

  if (open && !mounted) setMounted(true);
  if (visible && children !== shown) setShown(children);

  const closer = useRef(onClose);

  useEffect(() => {
    closer.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;

    logSheet('open');

    return () => logSheet('close');
  }, [open]);

  useEffect(() => {
    if (!open) return;

    return pushBack(
      () => {
        closer.current();
        return true;
      },
      () => true,
    );
  }, [open]);

  useEffect(() => {
    if (!mounted) return;

    if (open) void sheet.current?.present();
    else void sheet.current?.dismiss();
  }, [open, mounted]);

  if (!mounted || away) return null;

  return (
    <TrueSheet
      ref={sheet}
      detents={['auto']}
      maxContentHeight={height * MAX_SHARE}
      scrollableRef={scroll}
      backgroundColor={theme.card}
      cornerRadius={CORNER}
      grabber
      onDidDismiss={() => {
        setMounted(false);
        if (visible) onClose();
      }}
    >
      <FreshScrollContext>
        <SheetScrollContext value={scroll}>
          <View
            style={{
              flexShrink: 1,
              paddingBottom: insets.bottom + SPACE.section,
            }}
            className={cn('w-full px-4 pt-8', className)}
          >
            {shown}
          </View>
        </SheetScrollContext>
      </FreshScrollContext>
    </TrueSheet>
  );
};
