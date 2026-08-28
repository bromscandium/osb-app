import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTranslation } from 'react-i18next';

import { bottomPadding } from '@/lib/layout/bottom-space';

import {
  FloatingChromeProvider,
  useFloatingChrome,
} from '@/components/layout/FloatingChrome';
import { ScreenHeader } from '@/components/layout/ScreenHeader';
import { BackButton } from '@/components/navigation/BackButton';
import { LAYOUT, SPACE } from '@/config/spacing';
import { cn } from '@/lib/cn';

interface Props {
  leading?: React.ReactNode;
  back?: boolean;
  onBack?: () => void;
  bodyRef?: React.RefObject<ScrollView | null>;
  title?: string;
  action?: React.ReactNode;
  headerBelow?: React.ReactNode;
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
  const resolved = { ...DEFAULT_EDGES, ...edges };

  const padding = {
    paddingTop: resolved.top ? insets.top : 0,
    paddingBottom:
      floating > 0 || !resolved.bottom
        ? 0
        : bottomPadding(insets.bottom, SPACE.screenY),
  };

  const Body = scroll ? ScrollView : View;
  const inset = padded ? className : undefined;

  return (
    <View
      className="flex-1 bg-background"
      style={{ paddingTop: padding.paddingTop }}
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
          below={headerBelow}
        />
      ) : null}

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
          scroll ? { paddingBottom: padding.paddingBottom } : undefined
        }
        style={scroll ? undefined : { paddingBottom: padding.paddingBottom }}
      >
        {children}
      </Body>
    </View>
  );
};

export const Screen = (props: Props) => (
  <FloatingChromeProvider>
    <ScreenBody {...props} />
  </FloatingChromeProvider>
);
