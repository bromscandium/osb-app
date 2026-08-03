import { Search, SlidersHorizontal, X } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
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

/**
 * Sits at the bottom, where the thumb is, and rides above the keyboard when it
 * opens. Android does not resize the window under edge-to-edge, so the height
 * is taken from the keyboard events rather than left to the platform.
 */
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

  return (
    <View
      // Android resizes the window when the keyboard opens, so anchoring to
      // the bottom is enough. Offsetting by the keyboard height as well is
      // what left a gap.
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
    </View>
  );
};
