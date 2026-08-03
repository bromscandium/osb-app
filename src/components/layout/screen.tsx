import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';

interface Props {
  title?: string;
  action?: React.ReactNode;
  scroll?: boolean;
  edges?: { top?: boolean; bottom?: boolean };
  className?: string;
  children?: React.ReactNode;
}

const DEFAULT_EDGES = { top: false, bottom: true };

/**
 * The single place safe-area padding is applied. Screens never add their own
 * insets: the tab bar already covers the bottom inset for tab screens, so
 * doubling it here would leave a visible gap.
 */
export const Screen = ({
  title,
  action,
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
        <View className="flex-row items-center justify-between px-4 pb-2 pt-2">
          <Text variant="title" className="flex-1">
            {title}
          </Text>
          {action}
        </View>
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
