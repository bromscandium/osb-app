import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { IconButton } from '@/components/ui/IconButton';

export const AssistantButton = () => {
  const { t } = useTranslation();

  return (
    <IconButton
      icon="Bot"
      label={t('settings.ai')}
      size={22}
      plain
      onPress={() => router.push('/ai')}
    />
  );
};
