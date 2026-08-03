import { Search, SlidersHorizontal, X } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Keyboard, Platform, Pressable, View } from 'react-native';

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
 * Sits at the bottom, where the thumb already is, and rides above the keyboard.
 * Under edge-to-edge Android does not resize the window, so the offset has to
 * come from the keyboard events rather than from the platform.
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
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  useEffect(() => {
    const showEvent =
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent =
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const show = Keyboard.addListener(showEvent, (event) =>
      setKeyboardHeight(event.endCoordinates.height),
    );
    const hide = Keyboard.addListener(hideEvent, () => setKeyboardHeight(0));

    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  return (
    <View
      className="absolute inset-x-0 border-t border-border bg-card px-4 py-2"
      style={{ bottom: keyboardHeight }}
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
