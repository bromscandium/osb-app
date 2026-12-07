import { useId } from 'react';
import {
  Platform,
  ScrollView,
  View,
  type ScrollViewInstance,
} from 'react-native';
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
import { NativeHeader } from '@/components/navigation/NativeHeader';
import { ToolBar } from '@/components/layout/ToolBar';
import { LAYOUT, SPACE } from '@/config/spacing';
import { useBackSlide } from '@/features/navigation/hooks/useBackSlide';
import { cn } from '@/lib/cn';

interface Props {
  leading?: React.ReactNode;
  back?: boolean;
  onBack?: () => void;
  bodyRef?: React.RefObject<ScrollViewInstance | null>;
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

const topFor = (
  edge: boolean,
  title: string | undefined,
  inset: number,
): number => (edge && !(Platform.OS === 'ios' && title) ? inset : 0);

const bottomFor = (
  floating: number,
  edge: boolean,
  chrome: number,
  inset: number,
): number => {
  if (floating > 0 || !edge) return 0;

  return chrome > 0 ? chrome : bottomPadding(inset, SPACE.screenY);
};

const scrollBodyProps = (
  bodyRef: Props['bodyRef'],
  anchored: boolean,
  inset: string | undefined,
  paddingBottom: number,
) => ({
  ref: bodyRef,
  keyboardShouldPersistTaps: 'handled' as const,
  ...(anchored
    ? { maintainVisibleContentPosition: { minIndexForVisible: 0 } }
    : {}),
  className: 'flex-1',
  contentContainerClassName: inset,
  contentContainerStyle: { flexGrow: 1, paddingBottom },
});

const staticBodyProps = (inset: string | undefined, paddingBottom: number) => ({
  className: cn('flex-1', inset),
  style: { paddingBottom },
});

const Body = ({
  scroll = false,
  anchored = false,
  bodyRef,
  inset,
  paddingBottom,
  children,
}: Pick<Props, 'scroll' | 'anchored' | 'bodyRef' | 'children'> & {
  inset: string | undefined;
  paddingBottom: number;
}) =>
  scroll ? (
    <ScrollView
      showsVerticalScrollIndicator={false}
      {...scrollBodyProps(bodyRef, anchored, inset, paddingBottom)}
    >
      {children}
    </ScrollView>
  ) : (
    <View {...staticBodyProps(inset, paddingBottom)}>{children}</View>
  );

const Header = ({
  back,
  onBack,
  leading,
  title,
  action,
}: Pick<Props, 'back' | 'onBack' | 'leading' | 'action'> & {
  title: string;
}) => {
  const { t } = useTranslation();

  return (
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
  );
};

const ScreenHeaderSlot = ({
  back,
  onBack,
  leading,
  title,
  action,
}: Pick<Props, 'back' | 'onBack' | 'leading' | 'title' | 'action'>) => {
  if (!title) return null;

  if (Platform.OS === 'ios') {
    return (
      <NativeHeader back={back} title={title} onBack={onBack} action={action} />
    );
  }

  return (
    <Header
      back={back}
      onBack={onBack}
      leading={leading}
      title={title}
      action={action}
    />
  );
};

const Footer = ({
  paddingBottom,
  children,
}: {
  paddingBottom: number;
  children: React.ReactNode;
}) => (
  <View
    className={cn('border-t border-border', LAYOUT.screenX, 'py-3')}
    style={{ paddingBottom: paddingBottom || SPACE.screenY }}
  >
    {children}
  </View>
);

const ScreenBody = ({
  leading,
  back,
  onBack,
  bodyRef,
  title,
  action,
  headerBelow,
  footer,
  scroll,
  anchored,
  padded = true,
  edges,
  className = LAYOUT.screen,
  children,
}: Props) => {
  const insets = useSafeAreaInsets();
  const floating = useFloatingChrome();
  const focused = useIsFocused();
  const page = useId();
  const sliding = useBackSlide(page, focused);
  const resolved = { ...DEFAULT_EDGES, ...edges };

  const chrome = useBottomSpace() ?? 0;

  const paddingTop = topFor(resolved.top, title, insets.top);
  const paddingBottom = bottomFor(
    floating,
    resolved.bottom,
    chrome,
    insets.bottom,
  );

  return (
    <Animated.View
      className="flex-1 bg-background"
      style={[{ paddingTop }, Platform.OS === 'ios' ? undefined : sliding]}
    >
      <ScreenHeaderSlot
        back={back}
        onBack={onBack}
        leading={leading}
        title={title}
        action={action}
      />

      {headerBelow ? <ToolBar>{headerBelow}</ToolBar> : null}

      <Body
        scroll={scroll}
        anchored={anchored}
        bodyRef={bodyRef}
        inset={padded ? className : undefined}
        paddingBottom={paddingBottom}
      >
        {children}
      </Body>

      {footer ? <Footer paddingBottom={paddingBottom}>{footer}</Footer> : null}
    </Animated.View>
  );
};

export const Screen = (props: Props) => (
  <FloatingChromeProvider>
    <ScreenBody {...props} />
  </FloatingChromeProvider>
);
