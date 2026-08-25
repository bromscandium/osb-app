import Check from 'lucide-react-native/icons/check';
import { Pressable, View } from 'react-native';

import { asIconName } from '@/components/icons/names';
import { Icon } from '@/components/icons/Icon';
import { EntityBadge } from '@/components/rows/EntityBadge';
import { CurrencyMark } from '@/components/icons/currency/CurrencyMark';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/lib/theme';

export interface Option<T extends string> {
  value: T;
  label: string;
  hint?: string;
  swatch?: string;
  mark?: string;
  trailing?: string;
  icon?: string | null;
  color?: string | null;
  tint?: string;
}

export interface OptionSection<T extends string> {
  key: string;
  title: string;
  icon?: string | null;
  data: Option<T>[];
}

interface Props<T extends string> {
  options: readonly Option<T>[];
  sections?: readonly OptionSection<T>[];
  selected: T;
  onSelect: (value: T) => void;
}

export const OptionList = <T extends string>({
  options,
  sections,
  selected,
  onSelect,
}: Props<T>) => {
  const theme = useTheme();

  const groups: readonly OptionSection<T>[] =
    sections && sections.length > 0
      ? sections
      : [{ key: 'all', title: '', data: [...options] }];

  return (
    <View>
      {groups.map((group) => (
        <View key={group.key}>
          {group.title ? (
            <Text variant="caption" className="pt-3">
              {group.title}
            </Text>
          ) : null}

          {group.data.map((option) => (
            <Pressable
              key={option.value}
              accessibilityRole="button"
              accessibilityState={{ selected: option.value === selected }}
              className="flex-row items-center gap-3 py-3 active:opacity-70"
              onPress={() => onSelect(option.value)}
            >
              {option.mark ? (
                <CurrencyMark
                  code={option.mark}
                  color={theme.primary}
                  size={20}
                />
              ) : null}

              {option.swatch ? (
                <View
                  className="h-5 w-5 rounded-full"
                  style={{ backgroundColor: option.swatch }}
                />
              ) : null}

              {option.tint && option.icon ? (
                <Icon
                  name={asIconName(option.icon) ?? 'Shapes'}
                  size={22}
                  color={option.tint}
                />
              ) : null}

              {!option.tint && (option.icon || option.color) ? (
                <EntityBadge
                  name={option.label}
                  icon={asIconName(option.icon ?? null)}
                  color={option.color ?? null}
                  fallback="Shapes"
                  size={26}
                />
              ) : null}

              <View className="flex-1">
                <Text>{option.label}</Text>
                {option.hint ? (
                  <Text variant="caption">{option.hint}</Text>
                ) : null}
              </View>

              {option.trailing ? (
                <Text variant="caption">{option.trailing}</Text>
              ) : null}

              {option.value === selected ? (
                <Check color={theme.primary} size={18} strokeWidth={2} />
              ) : null}
            </Pressable>
          ))}
        </View>
      ))}
    </View>
  );
};
