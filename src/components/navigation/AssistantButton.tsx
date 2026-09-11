import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Icon } from '@/components/icons/Icon';
import { Press } from '@/components/ui/Press';
import { useTheme } from '@/lib/theme';

const SIZE = 38;

export const AssistantButton = () => {
  const { t } = useTranslation();
  const theme = useTheme();

  return (
    <Press
      accessibilityRole="button"
      accessibilityLabel={t('settings.ai')}
      hitSlop={8}
      onPress={() => router.push('/ai')}
    >
      <View
        className="items-center justify-center rounded-full"
        style={{
          width: SIZE,
          height: SIZE,
          backgroundColor: theme.primary,
        }}
      >
        <Icon name="Bot" size={21} color="#FFFFFF" strokeWidth={2} />
      </View>
    </Press>
  );
};
