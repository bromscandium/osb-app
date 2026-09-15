import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { IconButton } from '@/components/ui/IconButton';
import { Screen } from '@/components/layout/Screen';
import { ChatModeButton } from '@/features/ai/components/ChatModePicker';
import { ChatPanel } from '@/features/ai/components/ChatPanel';
import { READY, readReady } from '@/features/ai/domain/choice';
import { useFolderChrome } from '@/features/navigation/hooks/useFolderChrome';
import { useTheme } from '@/lib/theme';

const AiScreen = () => {
  const { t } = useTranslation();
  const theme = useTheme();
  const router = useRouter();

  const { data: readiness } = useQuery({ queryKey: READY, queryFn: readReady });

  useFolderChrome(
    <View className="flex-row items-center gap-2">
      <ChatModeButton ready={readiness?.kind === 'ready'} />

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
