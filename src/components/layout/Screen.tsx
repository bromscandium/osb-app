import { useId } from 'react';
import { ScrollView, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useIsFocused } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTranslation } from 'react-i18next';

import { bottomPadding } from '@/lib/layout/bottom-space';

import {
  FloatingChromeProvider,
  useFloatingChrome,
} from '@/components/layout/FloatingChrome';
import { useBottomSpace } from '@/components/navigation/BottomSpace';
import { ScreenHeader } from '@/components/layout/ScreenHeader';
import { BackButton } from '@/components/navigation/BackButton';
import { ToolBar } from '@/components/layout/ToolBar';
import { LAYOUT, SPACE } from '@/config/spacing';
import { useBackSlide } from '@/features/navigation/hooks/useBackSlide';
import { cn } from '@/lib/cn';

interface Props {
  leading?: React.ReactNode;
  back?: boolean;
  onBack?: () => void;
  bodyRef?: React.RefObject<ScrollView | null>;
  title?: string;
  action?: React.ReactNode;
  headerBelow?: React.ReactNode;
  footer?: React.ReactNode;
  scroll?: boolean;
  anchored?: boolean;
  padded?: boolean;
  edges?: { top?: boolean; bottom?: boolean };
  className?: string;
  children?: React.ReactNode;
}

const DEFAULT_EDGES = { top: true, bottom: true };

const ScreenBody = ({
  leading,
  back = false,
  onBack,
  bodyRef,
  title,
  action,
  headerBelow,
  footer,
  scroll = false,
  anchored = false,
  padded = true,
  edges,
  className = LAYOUT.screen,
  children,
}: Props) => {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const floating = useFloatingChrome();
  const focused = useIsFocused();
  const page = useId();
  const sliding = useBackSlide(page, focused);
  const resolved = { ...DEFAULT_EDGES, ...edges };

  const chrome = useBottomSpace() ?? 0;

  const padding = {
    paddingTop: resolved.top ? insets.top : 0,
    paddingBottom:
      floating > 0 || !resolved.bottom
        ? 0
        : chrome > 0
          ? chrome
          : bottomPadding(insets.bottom, SPACE.screenY),
  };

  const Body = scroll ? ScrollView : View;
  const inset = padded ? className : undefined;

  return (
    <Animated.View
      className="flex-1 bg-background"
      style={[{ paddingTop: padding.paddingTop }, sliding]}
    >
      {title ? (
        <ScreenHeader
          leading={
            back ? (
              <BackButton label={t('common.back')} onPress={onBack} />
            ) : (
              leading
            )
          }
          title={title}
          action={action}
        />
      ) : null}

      {headerBelow ? <ToolBar>{headerBelow}</ToolBar> : null}

      <Body
        ref={scroll ? bodyRef : undefined}
        showsVerticalScrollIndicator={false}
        {...(scroll ? { keyboardShouldPersistTaps: 'handled' as const } : {})}
        {...(scroll && anchored
          ? { maintainVisibleContentPosition: { minIndexForVisible: 0 } }
          : {})}
        className={cn('flex-1', scroll ? undefined : inset)}
        contentContainerClassName={scroll ? inset : undefined}
        contentContainerStyle={
          scroll
            ? { flexGrow: 1, paddingBottom: padding.paddingBottom }
            : undefined
        }
        style={scroll ? undefined : { paddingBottom: padding.paddingBottom }}
      >
        {children}
      </Body>

      {footer ? (
        <View
          className={cn('border-t border-border', LAYOUT.screenX, 'py-3')}
          style={{ paddingBottom: padding.paddingBottom || SPACE.screenY }}
        >
          {footer}
        </View>
      ) : null}
    </Animated.View>
  );
};

export const Screen = (props: Props) => (
  <FloatingChromeProvider>
    <ScreenBody {...props} />
  </FloatingChromeProvider>
);
