import Search from 'lucide-react-native/icons/search';
import X from 'lucide-react-native/icons/x';
import { Animated, Pressable, View } from 'react-native';

import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Input } from '@/components/ui/Input';
import { Text } from '@/components/ui/Text';
import { useBottomSpace } from '@/components/navigation/BottomSpace';
import { Icon } from '@/components/icons/Icon';
import type { IconName } from '@/components/icons/names';
import { useReportFloatingChrome } from '@/components/layout/FloatingChrome';
import { SPACE, LAYOUT } from '@/config/spacing';
import { useKeyboardHeight } from '@/hooks/useKeyboardHeight';
import { useOnce } from '@/hooks/useOnce';
import { useTheme } from '@/lib/theme';

const LIFT_SPAN = 2000;

interface Props {
  value: string;
  placeholder: string;
  filterCount?: number;
  filterLabel?: string;
  filterIcon?: IconName;
  clearLabel: string;
  createLabel?: string;
  inline?: boolean;
  onChange: (value: string) => void;
  onOpenFilters?: () => void;
  onCreate?: () => void;
}

export const SearchBar = ({
  value,
  placeholder,
  filterCount = 0,
  filterLabel,
  filterIcon = 'SlidersHorizontal',
  clearLabel,
  createLabel,
  inline = false,
  onChange,
  onOpenFilters,
  onCreate,
}: Props) => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  const keyboardHeight = useKeyboardHeight();
  const report = useReportFloatingChrome();
  const chrome = useBottomSpace() ?? 0;
  const below = chrome > 0 ? chrome : insets.bottom;
  const resting = chrome > 0 ? 0 : insets.bottom;
  const create = useOnce(onCreate ?? (() => undefined));

  const style = {
    paddingBottom: keyboardHeight.interpolate({
      inputRange: [0, Math.max(1, below)],
      outputRange: [SPACE.gutter + resting, SPACE.gutter],
      extrapolate: 'clamp' as const,
    }),
    transform: [
      {
        translateY: keyboardHeight.interpolate({
          inputRange: [0, below, below + LIFT_SPAN],
          outputRange: [0, 0, -LIFT_SPAN],
          extrapolate: 'clamp' as const,
        }),
      },
    ],
  };

  const row = (
    <View className="flex-row items-center gap-2">
      {onOpenFilters ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={filterLabel ?? ''}
          onPress={onOpenFilters}
          className="h-12 w-12 items-center justify-center rounded-lg border border-border active:opacity-70"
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
      <View className="h-12 flex-1 flex-row items-center gap-2 rounded-lg border border-input bg-background px-3">
        <Search color={theme.mutedForeground} size={18} />
        <Input
          className="h-12 flex-1 border-0 bg-transparent px-0"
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

      {onCreate ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={createLabel ?? ''}
          onPress={create}
          android_ripple={{ color: '#00000022' }}
          className="h-12 w-16 items-center justify-center rounded-lg active:opacity-90"
          style={{ backgroundColor: theme.primary }}
        >
          <Icon
            name="Plus"
            size={22}
            color={theme.background}
            strokeWidth={2.2}
          />
        </Pressable>
      ) : null}
    </View>
  );

  if (inline) return <View className="w-full">{row}</View>;

  return (
    <Animated.View
      onLayout={(event) => report(event.nativeEvent.layout.height)}
      style={style}
      className={`absolute inset-x-0 bottom-0 border-t border-border bg-card pt-3 ${LAYOUT.screenX}`}
    >
      {row}
    </Animated.View>
  );
};
