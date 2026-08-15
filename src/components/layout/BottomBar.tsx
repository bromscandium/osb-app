import { Animated, View } from 'react-native';

import { cn } from '@/lib/cn';
import { LAYOUT } from '@/config/spacing';
import { useKeyboardLift } from '@/hooks/useKeyboardLift';

interface Props {
  children: React.ReactNode;
  bar: React.ReactNode;
  className?: string;
}

export const BottomBar = ({ children, bar, className }: Props) => {
  const { height, room } = useKeyboardLift(0);

  return (
    <View className="flex-1">
      {children}

      <Animated.View
        style={{ paddingBottom: room }}
        className={cn(
          'border-t border-border bg-background pt-2',
          LAYOUT.screenX,
          className,
        )}
      >
        {bar}
      </Animated.View>

      <Animated.View style={{ height }} />
    </View>
  );
};
