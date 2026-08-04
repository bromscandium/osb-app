import { Search, SlidersHorizontal, X } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import Animated, {
  useAnimatedKeyboard,
  useAnimatedStyle,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { TAB_BAR_CONTENT_HEIGHT } from '@/lib/layout';
import { useTheme } from '@/lib/theme';

interface Props {
  value: string;
  placeholder: string;
  filterCount: number;
  filterLabel: string;
  clearLabel: string;
  onChange: (value: string) => void;
  onOpenFilters: () => void;
}

export const CustomSearchBar = ({
  value,
  placeholder,
  filterCount,
  filterLabel,
  clearLabel,
  onChange,
  onOpenFilters,
}: Props) => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  // Reanimated marks this deprecated in favour of react-native-keyboard-
  // controller, which ships native code and is therefore not in Expo Go.
  // Switching would force a development build for a single hook; revisit when
  // the notification module makes a development build necessary anyway.
  // eslint-disable-next-line @typescript-eslint/no-deprecated
  const keyboard = useAnimatedKeyboard();

  // The bar is anchored to the bottom of the tab screen, which already ends
  // above the tab bar. Lifting it by the full keyboard height therefore
  // overshoots by exactly the tab bar — which is the gap that kept appearing.
  const tabBarHeight = TAB_BAR_CONTENT_HEIGHT + insets.bottom;

  const style = useAnimatedStyle(() => ({
    transform: [
      { translateY: -Math.max(0, keyboard.height.value - tabBarHeight) },
    ],
  }));

  return (
    <Animated.View
      style={style}
      className="absolute inset-x-0 bottom-0 border-t border-border bg-card px-4 py-2"
    >
      <View className="flex-row items-center gap-2">
        <View className="h-11 flex-1 flex-row items-center gap-2 rounded-lg border border-input bg-background px-3">
          <Search color={theme.mutedForeground} size={18} />
          <Input
            className="h-11 flex-1 border-0 bg-transparent px-0"
            placeholder={placeholder}
            value={value}
            onChangeText={onChange}
            returnKeyType="search"
          />
          {value ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={clearLabel}
              onPress={() => onChange('')}
              className="active:opacity-70"
            >
              <X color={theme.mutedForeground} size={18} />
            </Pressable>
          ) : null}
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={filterLabel}
          onPress={onOpenFilters}
          className="h-11 w-11 items-center justify-center rounded-lg border border-border active:opacity-70"
        >
          <SlidersHorizontal
            color={filterCount > 0 ? theme.primary : theme.foreground}
            size={18}
          />
          {filterCount > 0 ? (
            <View className="absolute -right-1 -top-1 h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1">
              <Text variant="caption" tone="onPrimary">
                {filterCount}
              </Text>
            </View>
          ) : null}
        </Pressable>
      </View>
    </Animated.View>
  );
};
