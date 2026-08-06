import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Section } from '@/components/rows/Section';
import { DrawerScreen } from '@/components/layout/drawer-screen';
import { Text } from '@/components/ui/text';

const PLANNED_KEYS = [
  'ai.plannedEntry',
  'ai.plannedQuestions',
  'ai.plannedOffline',
] as const;

const AiScreen = () => {
  const { t } = useTranslation();

  return (
    <DrawerScreen scroll title={t('settings.ai')}>
      <View className="gap-4">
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
      </View>
    </DrawerScreen>
  );
};

export default AiScreen;
