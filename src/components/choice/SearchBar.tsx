import { Search, X } from 'lucide-react-native';
import { Animated, Pressable, View } from 'react-native';

import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Input } from '@/components/ui/Input';
import { Text } from '@/components/ui/Text';
import { useBottomSpace } from '@/components/navigation/BottomSpace';
import { Icon } from '@/components/icons/Icon';
import type { IconName } from '@/components/icons/names';
import { useReportFloatingChrome } from '@/components/layout/FloatingChrome';
import { TAB_BAR_CONTENT_HEIGHT } from '@/config/layout';
import { SPACE, LAYOUT } from '@/config/spacing';
import { useKeyboardHeight } from '@/hooks/useKeyboardHeight';
import { useTheme } from '@/lib/theme';

interface Props {
  value: string;
  placeholder: string;
  filterCount?: number;
  filterLabel?: string;
  filterIcon?: IconName;
  clearLabel: string;
  onChange: (value: string) => void;
  onOpenFilters?: () => void;
}

export const SearchBar = ({
  value,
  placeholder,
  filterCount = 0,
  filterLabel,
  filterIcon = 'SlidersHorizontal',
  clearLabel,
  onChange,
  onOpenFilters,
}: Props) => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  const keyboardHeight = useKeyboardHeight();
  const tabBarHeight = TAB_BAR_CONTENT_HEIGHT + insets.bottom;
  const report = useReportFloatingChrome();
  const chrome = useBottomSpace();

  const style = {
    paddingBottom: SPACE.inline + (chrome ?? insets.bottom),
    transform: [
      {
        translateY: keyboardHeight.interpolate({
          inputRange: [0, tabBarHeight, tabBarHeight + 1],
          outputRange: [0, 0, -1],
          extrapolate: 'clamp' as const,
        }),
      },
    ],
  };

  return (
    <Animated.View
      onLayout={(event) => report(event.nativeEvent.layout.height)}
      style={style}
      className={`absolute inset-x-0 bottom-0 border-t border-border bg-card pt-2 ${LAYOUT.screenX}`}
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

        {onOpenFilters ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={filterLabel ?? ''}
            onPress={onOpenFilters}
            className="h-11 w-11 items-center justify-center rounded-lg border border-border active:opacity-70"
          >
            <Icon
              name={filterIcon}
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
        ) : null}
      </View>
    </Animated.View>
  );
};
