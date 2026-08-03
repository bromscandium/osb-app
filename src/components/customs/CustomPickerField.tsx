import { ChevronDown, Plus } from 'lucide-react-native';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';

import {
  CustomOptionList,
  type Option,
} from '@/components/customs/CustomOptionList';
import { Text } from '@/components/ui/text';
import { useTheme } from '@/lib/theme';

interface Props<T extends string> {
  label: string;
  placeholder: string;
  options: readonly Option<T>[];
  value: T | null;
  onChange: (value: T) => void;
  error?: string;
  createLabel?: string;
  onCreate?: () => void;
}

export const CustomPickerField = <T extends string>({
  label,
  placeholder,
  options,
  value,
  onChange,
  error,
  createLabel,
  onCreate,
}: Props<T>) => {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const selected = options.find((option) => option.value === value);

  return (
    <View className="gap-1">
      <Text variant="label">{label}</Text>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={() => setOpen(true)}
        className="h-11 flex-row items-center rounded-lg border border-input bg-background px-3 active:opacity-70"
      >
        <Text className="flex-1" tone={selected ? 'default' : 'muted'}>
          {selected?.label ?? placeholder}
        </Text>
        <ChevronDown color={theme.mutedForeground} size={18} />
      </Pressable>

      {error ? (
        <Text variant="caption" tone="destructive">
          {error}
        </Text>
      ) : null}

      <Modal
        visible={open}
        animationType="slide"
        transparent
        onRequestClose={() => setOpen(false)}
      >
        <Pressable
          className="flex-1 justify-end bg-black/50"
          onPress={() => setOpen(false)}
        >
          <Pressable
            className="max-h-[70%] rounded-t-xl border-t border-border bg-card px-4 pb-8 pt-4"
            onPress={(event) => event.stopPropagation()}
          >
            <Text variant="heading" className="mb-2">
              {label}
            </Text>
            {onCreate && createLabel ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  setOpen(false);
                  onCreate();
                }}
                className="mb-2 flex-row items-center gap-3 rounded-lg border border-border px-3 py-3 active:opacity-70"
              >
                <Plus color={theme.primary} size={18} />
                <Text className="text-primary">{createLabel}</Text>
              </Pressable>
            ) : null}

            <ScrollView>
              <CustomOptionList
                options={options}
                selected={value ?? ('' as T)}
                onSelect={(next) => {
                  onChange(next);
                  setOpen(false);
                }}
              />
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
};
