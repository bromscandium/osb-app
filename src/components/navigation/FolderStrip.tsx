import { Animated, View } from 'react-native';

import { FolderChips } from '@/components/navigation/FolderChips';
import { useTabsStore } from '@/store/tabs';

interface Props {
  folders: readonly string[];
  top: number;
}

export const FolderStrip = ({ folders, top }: Props) => {
  const here = useTabsStore((state) => state.here);
  const jumpTo = useTabsStore((state) => state.jumpTo);
  const position = useTabsStore((state) => state.position);

  const last = Math.max(1, folders.length);

  const seen = position
    ? position.interpolate({
        inputRange: [0, 1, last, last + 1],
        outputRange: [0, 1, 1, 0],
        extrapolate: 'clamp',
      })
    : 1;

  return (
    <Animated.View
      pointerEvents={folders.includes(here) ? 'box-none' : 'none'}
      className="absolute inset-x-0 bg-background"
      style={{ top, opacity: seen }}
    >
      <View className="border-y border-border">
        <FolderChips
          folders={folders}
          active={here}
          position={position}
          onPick={jumpTo}
        />
      </View>
    </Animated.View>
  );
};
