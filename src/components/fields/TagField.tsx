import { useState } from 'react';
import { View } from 'react-native';

import { Press } from '@/components/ui/Press';
import { Overlay } from '@/components/overlays/Overlay';
import { useTranslation } from 'react-i18next';
import { SearchInput } from '@/components/choice/SearchInput';
import { SheetScrollView } from '@/components/overlays/SheetScroll';
import { OverlayTitle } from '@/components/overlays/OverlayTitle';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { LAYOUT } from '@/config/spacing';
import { cn } from '@/lib/cn';
import { useSquare } from '@/hooks/useSquare';
import { paintOf } from '@/features/appearance/domain/entity-colors';

export interface TagOption {
  id: string;
  name: string;
  color: string | null;
}

interface Props {
  label: string;
  placeholder: string;
  createLabel: string;
  options: readonly TagOption[];
  selected: readonly string[];
  onChange: (ids: string[]) => void;
  onCreate: (name: string) => Promise<string>;
}

export const TagField = ({
  label,
  placeholder,
  createLabel,
  options,
  selected,
  onChange,
  onCreate,
}: Props) => {
  const { t } = useTranslation();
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

  const square = useSquare();

  const toggle = (id: string) =>
    onChange(
      selected.includes(id)
        ? selected.filter((entry) => entry !== id)
        : [...selected, id],
    );

  return (
    <View className="gap-1">
      <Press
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={() => {
          setQuery('');
          setOpen(true);
        }}
        style={{ minHeight: square(52).height, alignContent: 'center' }}
        className="flex-row flex-wrap items-center gap-2 rounded-lg border border-input bg-background px-3 py-2 active:opacity-70"
      >
        {chosen.length === 0 ? (
          <Text tone="muted">{placeholder}</Text>
        ) : (
          chosen.map((tag) => (
            <View
              key={tag.id}
              className="rounded-full border px-3 py-1"
              style={{
                borderColor: paintOf(tag),
                backgroundColor: `${paintOf(tag)}1F`,
              }}
            >
              <Text variant="caption" style={{ color: paintOf(tag) }}>
                {tag.name}
              </Text>
            </View>
          ))
        )}
      </Press>

      <Overlay visible={open} onClose={() => setOpen(false)}>
        <OverlayTitle>{label}</OverlayTitle>

        <SheetScrollView
          className="max-h-72"
          showsVerticalScrollIndicator={false}
        >
          <View className="flex-row flex-wrap gap-2">
            {matching.map((option) => {
              const active = selected.includes(option.id);

              return (
                <Press
                  key={option.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => toggle(option.id)}
                  className="rounded-full border px-4 py-2 active:opacity-70"
                  style={{
                    borderColor: paintOf(option),
                    backgroundColor: active
                      ? `${paintOf(option)}1F`
                      : 'transparent',
                  }}
                >
                  <Text variant="label" style={{ color: paintOf(option) }}>
                    {option.name}
                  </Text>
                </Press>
              );
            })}
          </View>
        </SheetScrollView>

        <View className={cn('pt-4', LAYOUT.fieldGap)}>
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

          <SearchInput
            value={query}
            onChange={setQuery}
            placeholder={t('common.search')}
          />
        </View>
      </Overlay>
    </View>
  );
};
