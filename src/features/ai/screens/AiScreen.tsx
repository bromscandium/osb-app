import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Stack } from '@/components/layout/Stack';

import { Section } from '@/components/rows/Section';
import { DrawerScreen } from '@/components/layout/DrawerScreen';
import { Text } from '@/components/ui/Text';

const PLANNED_KEYS = [
  'ai.plannedEntry',
  'ai.plannedQuestions',
  'ai.plannedOffline',
] as const;

const AiScreen = () => {
  const { t } = useTranslation();

  return (
    <DrawerScreen scroll title={t('settings.ai')}>
      <Stack>
        <Section title={t('settings.ai')} hint={t('ai.empty')}>
          <Text variant="caption">{t('ai.emptyHint')}</Text>
        </Section>

        <Section title={t('ai.planned')}>
          <View className="gap-3 pt-1">
            {PLANNED_KEYS.map((key) => (
              <View key={key} className="flex-row gap-2">
                <Text tone="muted">•</Text>
                <Text className="flex-1">{t(key)}</Text>
              </View>
            ))}
          </View>
        </Section>

        <Section title={t('ai.privacy')}>
          <Text variant="caption">{t('settings.aiKeyHint')}</Text>
          <Text variant="caption" className="pt-2">
            {t('ai.privacyHint')}
          </Text>
        </Section>
      </Stack>
    </DrawerScreen>
  );
};

export default AiScreen;
