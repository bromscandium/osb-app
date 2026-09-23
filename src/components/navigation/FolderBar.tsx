import { useMemo } from 'react';
import { useRoute } from 'expo-router';
import { Animated, useWindowDimensions, View } from 'react-native';

import { FolderChips } from '@/components/navigation/FolderChips';
import { ToolBar } from '@/components/layout/ToolBar';
import { ALL_TAB_NAMES } from '@/config/tab-config';
import { useNavigationStore } from '@/store/navigation';
import { useTabsStore } from '@/store/tabs';

interface Props {
  children?: React.ReactNode;
}

export const FolderBar = ({ children }: Props) => {
  const { name } = useRoute();
  const { width } = useWindowDimensions();

  const here = useTabsStore((state) => state.here);
  const jumpTo = useTabsStore((state) => state.jumpTo);
  const position = useTabsStore((state) => state.position);
  const visibleTabs = useNavigationStore((state) => state.visibleTabs);

  const folders = useMemo(
    () => visibleTabs.filter((one) => ALL_TAB_NAMES.includes(one)),
    [visibleTabs],
  );

  const last = folders.length;
  const at = folders.indexOf(name) + 1;

  const far = Math.max(2, last);

  const held = position
    ? position.interpolate({
        inputRange: [1, far],
        outputRange: [(1 - at) * width, (far - at) * width],
        extrapolate: 'clamp',
      })
    : 0;

  const mine = name === here;

  return (
    <Animated.View
      pointerEvents={mine ? 'box-none' : 'none'}
      style={{ transform: [{ translateX: held }], opacity: mine ? 1 : 0 }}
    >
      <View className="border-y border-border">
        <FolderChips
          folders={folders}
          active={here}
          position={position}
          onPick={jumpTo}
        />
      </View>

      <View className="border-b border-border">
        <ToolBar>{children}</ToolBar>
      </View>
    </Animated.View>
  );
};
