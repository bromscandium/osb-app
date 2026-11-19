import Search from 'lucide-react-native/icons/search';
import X from 'lucide-react-native/icons/x';
import { Animated, View } from 'react-native';

import { Press } from '@/components/ui/Press';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Input } from '@/components/ui/Input';
import { SquareButton } from '@/components/ui/SquareButton';
import { Text } from '@/components/ui/Text';
import { useBottomSpace } from '@/components/navigation/BottomSpace';
import type { IconName } from '@/components/icons/names';
import { useReportFloatingChrome } from '@/components/layout/FloatingChrome';
import { SPACE, LAYOUT } from '@/config/spacing';
import { useKeyboardHeight } from '@/hooks/useKeyboardHeight';
import { useOnce } from '@/hooks/useOnce';
import { useTheme } from '@/lib/theme';
import { useSquare } from '@/hooks/useSquare';

const LIFT_SPAN = 2000;

const liftStyle = (
  keyboardHeight: Animated.Value,
  chrome: number,
  bottom: number,
) => {
  const below = chrome > 0 ? chrome : bottom;
  const resting = chrome > 0 ? 0 : bottom;

  return {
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
};

const FilterButton = ({
  icon,
  label,
  count,
  onPress,
}: {
  icon: IconName;
  label?: string;
  count: number;
  onPress: () => void;
}) => {
  const theme = useTheme();

  return (
    <SquareButton
      icon={icon}
      label={label ?? ''}
      tone={count > 0 ? theme.primary : undefined}
      onPress={onPress}
    >
      {count > 0 ? (
        <View className="absolute -right-1 -top-1 h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1">
          <Text variant="caption" tone="onPrimary">
            {count}
          </Text>
        </View>
      ) : null}
    </SquareButton>
  );
};

const ClearButton = ({
  shown,
  label,
  onPress,
}: {
  shown: boolean;
  label: string;
  onPress: () => void;
}) => {
  const theme = useTheme();

  if (!shown) return null;

  return (
    <Press
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      className="active:opacity-70"
    >
      <X color={theme.mutedForeground} size={18} />
    </Press>
  );
};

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
  const square = useSquare();
  const insets = useSafeAreaInsets();

  const keyboardHeight = useKeyboardHeight();
  const report = useReportFloatingChrome();
  const chrome = useBottomSpace() ?? 0;
  const create = useOnce(onCreate ?? (() => undefined));
  const style = liftStyle(keyboardHeight, chrome, insets.bottom);

  const row = (
    <View className="flex-row items-center gap-2">
      {onOpenFilters ? (
        <FilterButton
          icon={filterIcon}
          label={filterLabel}
          count={filterCount}
          onPress={onOpenFilters}
        />
      ) : null}
      <View
        style={{ height: square(48).height }}
        className="flex-1 flex-row items-center gap-2 rounded-lg border border-input bg-background px-3"
      >
        <Search color={theme.mutedForeground} size={18} />
        <Input
          style={{ height: square(48).height - 2 }}
          className="flex-1 border-0 bg-transparent px-0"
          placeholder={placeholder}
          value={value}
          onChangeText={onChange}
          returnKeyType="search"
        />
        <ClearButton
          shown={Boolean(value)}
          label={clearLabel}
          onPress={() => onChange('')}
        />
      </View>

      {onCreate ? (
        <SquareButton
          icon="Plus"
          label={createLabel ?? ''}
          wide={64}
          look="primary"
          iconSize={22}
          strokeWidth={2.2}
          onPress={create}
        />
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
