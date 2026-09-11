import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Icon } from '@/components/icons/Icon';
import { Press } from '@/components/ui/Press';
import { Text } from '@/components/ui/Text';
import type { HubSection } from '@/config/hub-config';
import { useTheme } from '@/lib/theme';

const TILE = 34;

interface Props {
  sections: readonly HubSection[];
}

export const HubList = ({ sections }: Props) => {
  const { t } = useTranslation();
  const theme = useTheme();

  return (
    <View className="gap-4">
      {sections.map((section) => (
        <View key={section.key} className="overflow-hidden rounded-2xl bg-card">
          {section.entries.map((entry, at) => (
            <Press
              key={entry.labelKey}
              accessibilityRole="button"
              accessibilityLabel={t(entry.labelKey)}
              onPress={() => router.push(entry.href)}
              className="flex-row items-center gap-3 px-3 py-3"
            >
              <View
                className="items-center justify-center rounded-xl"
                style={{
                  width: TILE,
                  height: TILE,
                  backgroundColor: entry.tint,
                }}
              >
                <Icon
                  name={entry.icon}
                  size={19}
                  color="#FFFFFF"
                  strokeWidth={2}
                />
              </View>

              <Text className="flex-1" numberOfLines={1}>
                {t(entry.labelKey)}
              </Text>

              <Icon
                name="ChevronRight"
                size={18}
                color={theme.mutedForeground}
                strokeWidth={1.75}
              />

              {at < section.entries.length - 1 ? (
                <View
                  className="absolute bottom-0 right-0 h-px bg-border"
                  style={{ left: TILE + 24 }}
                />
              ) : null}
            </Press>
          ))}
        </View>
      ))}
    </View>
  );
};
