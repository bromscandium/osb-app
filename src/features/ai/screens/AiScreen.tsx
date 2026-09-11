import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { IconButton } from '@/components/ui/IconButton';
import { Screen } from '@/components/layout/Screen';
import { faqLink } from '@/features/help/domain/entry';
import { ChatPanel } from '@/features/ai/components/ChatPanel';
import { useFolderChrome } from '@/features/navigation/hooks/useFolderChrome';
import { useTheme } from '@/lib/theme';

const AiScreen = () => {
  const { t } = useTranslation();
  const theme = useTheme();
  const router = useRouter();

  useFolderChrome(
    <View className="flex-row items-center gap-2">
      <IconButton
        icon="Info"
        label={t('settings.faq')}
        tone={theme.mutedForeground}
        onPress={() => router.push(faqLink('ai'))}
      />

      <IconButton
        icon="Settings"
        label={t('ai.setup')}
        tone={theme.mutedForeground}
        onPress={() => router.push('/ai/setup')}
      />
    </View>,
  );

  return (
    <Screen padded={false} edges={{ top: false, bottom: false }}>
      <ChatPanel />
    </Screen>
  );
};

export default AiScreen;
