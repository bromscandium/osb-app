import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { CustomOverlay } from '@/components/customs/CustomOverlay';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { LAYOUT } from '@/lib/spacing';
import { cn } from '@/lib/utils';

export interface TagOption {
  id: string;
  name: string;
  color: string | null;
}

interface Props {
  label: string;
  placeholder: string;
  createLabel: string;
  doneLabel: string;
  options: readonly TagOption[];
  selected: readonly string[];
  onChange: (ids: string[]) => void;
  onCreate: (name: string) => Promise<string>;
}

export const CustomTagField = ({
  label,
  placeholder,
  createLabel,
  doneLabel,
  options,
  selected,
  onChange,
  onCreate,
}: Props) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  const needle = query.trim().toLowerCase();
  const matching = needle
    ? options.filter((option) => option.name.toLowerCase().includes(needle))
    : options;

  const exact = options.some(
    (option) => option.name.toLowerCase() === needle && needle.length > 0,
  );

  const chosen = options.filter((option) => selected.includes(option.id));

  const toggle = (id: string) =>
    onChange(
      selected.includes(id)
        ? selected.filter((entry) => entry !== id)
        : [...selected, id],
    );

  return (
    <View className="gap-1">
      <Text variant="label">{label}</Text>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={() => {
          setQuery('');
          setOpen(true);
        }}
        className="min-h-11 flex-row flex-wrap items-center gap-2 rounded-lg border border-input bg-background px-3 py-2 active:opacity-70"
      >
        {chosen.length === 0 ? (
          <Text tone="muted">{placeholder}</Text>
        ) : (
          chosen.map((tag) => (
            <View
              key={tag.id}
              className="rounded-full border border-border px-3 py-1"
            >
              <Text variant="caption">{tag.name}</Text>
            </View>
          ))
        )}
      </Pressable>

      <CustomOverlay visible={open} onClose={() => setOpen(false)}>
        <Text variant="heading" className="pb-3">
          {label}
        </Text>

        <Input
          value={query}
          onChangeText={setQuery}
          placeholder={placeholder}
          autoCorrect={false}
        />

        <ScrollView className="mt-3 max-h-72">
          <View className="flex-row flex-wrap gap-2">
            {matching.map((option) => {
              const active = selected.includes(option.id);

              return (
                <Pressable
                  key={option.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => toggle(option.id)}
                  className={cn(
                    'rounded-full border px-4 py-2 active:opacity-70',
                    active ? 'border-primary bg-secondary' : 'border-border',
                  )}
                >
                  <Text variant="label" tone={active ? 'primary' : 'muted'}>
                    {option.name}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </ScrollView>

        <View className={cn('pt-3', LAYOUT.fieldGap)}>
          {needle.length > 0 && !exact ? (
            <Button
              variant="outline"
              label={`${createLabel} “${query.trim()}”`}
              onPress={() => {
                void onCreate(query.trim()).then((id) => {
                  onChange([...selected, id]);
                  setQuery('');
                });
              }}
            />
          ) : null}

          <Button label={doneLabel} onPress={() => setOpen(false)} />
        </View>
      </CustomOverlay>
    </View>
  );
};
