import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { Icon } from '@/components/icons/Icon';
import { DrawerScreen } from '@/components/layout/DrawerScreen';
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
        <View className="flex-row items-center">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('settings.faq')}
            onPress={() => router.push('/faq/ai')}
            className="h-11 w-11 items-center justify-center rounded-lg active:opacity-70"
          >
            <Icon name="Info" size={20} color={theme.mutedForeground} />
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('ai.setup')}
            onPress={() => router.push('/ai/setup')}
            className="h-11 w-11 items-center justify-center rounded-lg active:opacity-70"
          >
            <Icon name="Settings" size={20} color={theme.mutedForeground} />
          </Pressable>
        </View>
      }
    >
      <ChatPanel />
    </DrawerScreen>
  );
};

export default AiScreen;
