import { Check } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { useTheme } from '@/lib/theme';

export interface Option<T extends string> {
  value: T;
  label: string;
  hint?: string;
  swatch?: string;
  icon?: string | null;
  color?: string | null;
}

export interface OptionSection<T extends string> {
  key: string;
  title: string;
  icon?: string | null;
  data: Option<T>[];
}

interface Props<T extends string> {
  options: readonly Option<T>[];
  selected: T;
  onSelect: (value: T) => void;
}

export const OptionList = <T extends string>({
  options,
  selected,
  onSelect,
}: Props<T>) => {
  const theme = useTheme();

  return (
    <View>
      {options.map((option) => (
        <Pressable
          key={option.value}
          accessibilityRole="button"
          accessibilityState={{ selected: option.value === selected }}
          className="flex-row items-center gap-3 py-3 active:opacity-70"
          onPress={() => onSelect(option.value)}
        >
          {option.swatch ? (
            <View
              className="h-5 w-5 rounded-full"
              style={{ backgroundColor: option.swatch }}
            />
          ) : null}

          <View className="flex-1">
            <Text>{option.label}</Text>
            {option.hint ? <Text variant="caption">{option.hint}</Text> : null}
          </View>

          {option.value === selected ? (
            <Check color={theme.primary} size={18} strokeWidth={2} />
          ) : null}
        </Pressable>
      ))}
    </View>
  );
};
