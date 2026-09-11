import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Icon } from '@/components/icons/Icon';
import { Press } from '@/components/ui/Press';
import { Text } from '@/components/ui/Text';
import type { HubEntry } from '@/config/hub-config';
import type { HubFacts } from '@/features/hubs/hooks/useHubFacts';
import { useTheme } from '@/lib/theme';

const TILE = 32;

interface Props {
  entries: readonly HubEntry[];
  facts?: HubFacts;
}

export const HubList = ({ entries, facts = {} }: Props) => {
  const { t } = useTranslation();
  const theme = useTheme();

  return (
    <View className="overflow-hidden rounded-2xl bg-card">
      {entries.map((entry, at) => {
        const fact = facts[entry.href] ?? null;

        return (
          <Press
            key={entry.labelKey}
            accessibilityRole="button"
            accessibilityLabel={t(entry.labelKey)}
            onPress={() => router.push(entry.href)}
            className="flex-row items-center gap-3 px-3 py-3"
          >
            <View
              className="items-center justify-center rounded-full"
              style={{
                width: TILE,
                height: TILE,
                backgroundColor: entry.tint,
              }}
            >
              <Icon
                name={entry.icon}
                size={16}
                color="#FFFFFF"
                strokeWidth={2}
              />
            </View>

            <View className="flex-1">
              <Text numberOfLines={1}>{t(entry.labelKey)}</Text>
              {fact ? (
                <Text variant="caption" numberOfLines={1}>
                  {fact}
                </Text>
              ) : null}
            </View>

            <Icon
              name="ChevronRight"
              size={18}
              color={theme.mutedForeground}
              strokeWidth={1.75}
            />

            {at < entries.length - 1 ? (
              <View
                className="absolute bottom-0 right-0 h-px bg-border"
                style={{ left: TILE + 24 }}
              />
            ) : null}
          </Press>
        );
      })}
    </View>
  );
};
