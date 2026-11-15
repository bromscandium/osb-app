import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { Stack } from '@/components/layout/Stack';

import { asIconName } from '@/components/icons/names';
import { EntityBadge } from '@/components/rows/EntityBadge';
import { Text } from '@/components/ui/Text';
import { cn } from '@/lib/cn';
import { logRow, logTap } from '@/lib/log/ui';

interface Option<T extends string> {
  value: T;
  label: string;
  icon?: string | null;
  color?: string | null;
  tint?: string;
}

interface Props<T extends string> {
  title?: string;
  options: readonly Option<T>[];
  selected: readonly T[];
  badges?: boolean;
  expanded?: boolean;
  onToggle: (value: T) => void;
}

const SHOWN_AT_FIRST = 5;

const chipTint = (active: boolean, tint: string | undefined) =>
  active && tint
    ? { borderColor: tint, backgroundColor: `${tint}1F` }
    : undefined;

export const ChipGroup = <T extends string>({
  title,
  options,
  selected,
  badges = false,
  expanded = false,
  onToggle,
}: Props<T>) => {
  const { t } = useTranslation();
  const [opened, setAll] = useState(false);
  const all = expanded || opened;

  const chosen = options.filter((option) => selected.includes(option.value));
  const shown =
    all || options.length <= SHOWN_AT_FIRST
      ? options
      : [
          ...chosen,
          ...options
            .filter((option) => !selected.includes(option.value))
            .slice(0, Math.max(0, SHOWN_AT_FIRST - chosen.length)),
        ];

  return (
    <Stack gap="inline">
      {title ? (
        <Text variant="label" tone="muted">
          {title}
        </Text>
      ) : null}

      <View className="flex-row flex-wrap gap-2">
        {shown.map((option, at) => {
          const active = selected.includes(option.value);

          return (
            <Pressable
              key={option.value}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => {
                logRow('chips', at);
                onToggle(option.value);
              }}
              className={cn(
                'h-10 flex-row items-center justify-center gap-2 rounded-full border px-4',
                'active:opacity-70',
                active ? 'border-primary bg-secondary' : 'border-border',
              )}
              style={chipTint(active, option.tint)}
            >
              {badges || option.icon || option.color ? (
                <EntityBadge
                  name={option.label}
                  icon={asIconName(option.icon ?? null)}
                  color={option.color ?? null}
                  fallback="Shapes"
                  size={22}
                />
              ) : null}

              <Text
                variant="label"
                numberOfLines={1}
                tone={active ? 'primary' : 'default'}
                style={option.tint ? { color: option.tint } : undefined}
              >
                {option.label}
              </Text>
            </Pressable>
          );
        })}

        {options.length > shown.length ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              logTap({ kind: 'chip', label: t('common.showAll') });
              setAll(true);
            }}
            className="h-10 flex-row items-center justify-center rounded-full border border-border px-4 active:opacity-70"
          >
            <Text variant="label" tone="primary">
              {t('common.showAll')}
            </Text>
          </Pressable>
        ) : null}
      </View>
    </Stack>
  );
};
