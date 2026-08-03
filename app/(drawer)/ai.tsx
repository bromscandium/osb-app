import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { CustomSection } from '@/components/customs/CustomSection';
import { Screen } from '@/components/layout/screen';
import { Text } from '@/components/ui/text';

const PLANNED_KEYS = [
  'ai.plannedEntry',
  'ai.plannedQuestions',
  'ai.plannedOffline',
] as const;

const AiScreen = () => {
  const { t } = useTranslation();

  return (
    <Screen scroll className="px-4 py-4">
      <View className="gap-4">
        <CustomSection title={t('settings.ai')} hint={t('ai.empty')}>
          <Text variant="caption">{t('ai.emptyHint')}</Text>
        </CustomSection>

        <CustomSection title={t('ai.planned')}>
          <View className="gap-3 pt-1">
            {PLANNED_KEYS.map((key) => (
              <View key={key} className="flex-row gap-2">
                <Text tone="muted">•</Text>
                <Text className="flex-1">{t(key)}</Text>
              </View>
            ))}
          </View>
        </CustomSection>

        <CustomSection title={t('ai.privacy')}>
          <Text variant="caption">{t('settings.aiKeyHint')}</Text>
          <Text variant="caption" className="pt-2">
            {t('ai.privacyHint')}
          </Text>
        </CustomSection>
      </View>
    </Screen>
  );
};

export default AiScreen;
