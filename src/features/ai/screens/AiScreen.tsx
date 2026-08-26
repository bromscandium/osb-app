import { useRouter, type Href } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { IconButton } from '@/components/ui/IconButton';
import { DrawerScreen } from '@/components/layout/DrawerScreen';
import { faqLink } from '@/features/help/domain/entry';
import { ChatPanel } from '@/features/ai/components/ChatPanel';
import { useTheme } from '@/lib/theme';

const AiScreen = () => {
  const { t } = useTranslation();
  const theme = useTheme();
  const router = useRouter();

  return (
    <DrawerScreen
      padded={false}
      edges={{ bottom: false }}
      title={t('settings.ai')}
      action={
        <View className="flex-row items-center gap-2">
          <IconButton
            icon="Info"
            label={t('settings.faq')}
            tone={theme.mutedForeground}
            onPress={() => router.push(faqLink('ai', '/ai') as Href)}
          />

          <IconButton
            icon="Settings"
            label={t('ai.setup')}
            tone={theme.mutedForeground}
            onPress={() => router.push('/ai/setup')}
          />
        </View>
      }
    >
      <ChatPanel />
    </DrawerScreen>
  );
};

export default AiScreen;
