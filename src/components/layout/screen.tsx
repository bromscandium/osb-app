import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ScreenHeader } from '@/components/layout/screen-header';
import { cn } from '@/lib/utils';

interface Props {
  leading?: React.ReactNode;
  title?: string;
  action?: React.ReactNode;
  headerBelow?: React.ReactNode;
  scroll?: boolean;
  edges?: { top?: boolean; bottom?: boolean };
  className?: string;
  children?: React.ReactNode;
}

/**
 * Every screen draws its own header, so every screen owns the top inset. Tab
 * screens opt out of the bottom one because the tab bar already covers it.
 */
const DEFAULT_EDGES = { top: true, bottom: true };

/**
 * The single place safe-area padding is applied. Screens never add their own
 * insets: the tab bar already covers the bottom inset for tab screens, so
 * doubling it here would leave a visible gap.
 */
export const Screen = ({
  leading,
  title,
  action,
  headerBelow,
  scroll = false,
  edges,
  className,
  children,
}: Props) => {
  const insets = useSafeAreaInsets();
  const resolved = { ...DEFAULT_EDGES, ...edges };

  const padding = {
    paddingTop: resolved.top ? insets.top : 0,
    paddingBottom: resolved.bottom ? insets.bottom : 0,
  };

  const Body = scroll ? ScrollView : View;

  return (
    <View
      className="flex-1 bg-background"
      style={{ paddingTop: padding.paddingTop }}
    >
      {title ? (
        <ScreenHeader
          leading={leading}
          title={title}
          action={action}
          below={headerBelow}
        />
      ) : null}

      <Body
        className={cn('flex-1', className)}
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
