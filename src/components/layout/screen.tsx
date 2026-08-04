import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ScreenHeader } from '@/components/layout/screen-header';
import { SPACE } from '@/lib/spacing';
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

const DEFAULT_EDGES = { top: true, bottom: true };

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
        className={cn('flex-1', scroll ? undefined : className)}
        contentContainerClassName={scroll ? className : undefined}
        contentContainerStyle={
          scroll
            ? { paddingBottom: padding.paddingBottom + SPACE.screenY }
            : undefined
        }
        style={scroll ? undefined : { paddingBottom: padding.paddingBottom }}
      >
        {children}
      </Body>
    </View>
  );
};
