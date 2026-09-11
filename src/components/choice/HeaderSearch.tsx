import { View } from 'react-native';

import { Icon } from '@/components/icons/Icon';
import type { IconName } from '@/components/icons/names';
import { Input } from '@/components/ui/Input';
import { Press } from '@/components/ui/Press';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/lib/theme';

interface Props {
  value: string;
  placeholder: string;
  clearLabel: string;
  filterCount?: number;
  filterLabel?: string;
  filterIcon?: IconName;
  onChange: (value: string) => void;
  onOpenFilters?: () => void;
}

export const HeaderSearch = ({
  value,
  placeholder,
  clearLabel,
  filterCount = 0,
  filterLabel,
  filterIcon = 'SlidersHorizontal',
  onChange,
  onOpenFilters,
}: Props) => {
  const theme = useTheme();

  return (
    <View className="flex-row items-center gap-2">
      <View className="flex-1 justify-center">
        <View className="absolute left-3 z-10">
          <Icon
            name="Search"
            size={18}
            color={theme.mutedForeground}
            strokeWidth={1.9}
          />
        </View>

        <Input
          value={value}
          placeholder={placeholder}
          onChangeText={onChange}
          returnKeyType="search"
          className="h-11 rounded-full border-0 bg-secondary pl-10 pr-10"
        />

        {value.length > 0 ? (
          <Press
            accessibilityRole="button"
            accessibilityLabel={clearLabel}
            hitSlop={8}
            onPress={() => onChange('')}
            className="absolute right-2"
          >
            <Icon
              name="X"
              size={18}
              color={theme.mutedForeground}
              strokeWidth={1.9}
            />
          </Press>
        ) : null}
      </View>

      {onOpenFilters ? (
        <Press
          accessibilityRole="button"
          accessibilityLabel={filterLabel ?? ''}
          onPress={onOpenFilters}
          className="h-11 w-11 items-center justify-center rounded-full bg-secondary"
        >
          <Icon
            name={filterIcon}
            size={19}
            color={filterCount > 0 ? theme.primary : theme.mutedForeground}
            strokeWidth={1.9}
          />

          {filterCount > 0 ? (
            <View
              className="absolute right-1 top-1 h-4 min-w-4 items-center justify-center rounded-full px-1"
              style={{ backgroundColor: theme.primary }}
            >
              <Text variant="caption" style={{ color: '#FFFFFF', fontSize: 9 }}>
                {String(filterCount)}
              </Text>
            </View>
          ) : null}
        </Press>
      ) : null}
    </View>
  );
};
