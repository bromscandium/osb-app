import { View } from 'react-native';

import { Icon } from '@/components/icons/Icon';
import type { IconName } from '@/components/icons/names';
import { Press } from '@/components/ui/Press';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/lib/theme';

export interface RailOption<T extends string> {
  value: T;
  label: string;
  icon?: IconName;
}

interface Props<T extends string> {
  options: readonly RailOption<T>[];
  value: T;
  onChange: (value: T) => void;
}

export const RAIL_WIDTH = 74;

export const SideRail = <T extends string>({
  options,
  value,
  onChange,
}: Props<T>) => {
  const theme = useTheme();

  return (
    <View
      className="gap-1 border-r border-border py-1 pr-1"
      style={{ width: RAIL_WIDTH }}
    >
      {options.map((option) => {
        const chosen = option.value === value;

        return (
          <Press
            key={option.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: chosen }}
            onPress={() => onChange(option.value)}
            className="items-center gap-1 rounded-lg px-1 py-2.5"
            style={
              chosen ? { backgroundColor: `${theme.primary}1F` } : undefined
            }
          >
            {option.icon ? (
              <Icon
                name={option.icon}
                size={18}
                strokeWidth={chosen ? 2.2 : 1.8}
                color={chosen ? theme.primary : theme.mutedForeground}
              />
            ) : null}

            <Text
              variant="caption"
              numberOfLines={2}
              className="text-center"
              tone={chosen ? 'primary' : 'muted'}
            >
              {option.label}
            </Text>
          </Press>
        );
      })}
    </View>
  );
};
