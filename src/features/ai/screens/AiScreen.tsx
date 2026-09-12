import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { IconButton } from '@/components/ui/IconButton';
import { Screen } from '@/components/layout/Screen';
import { ChatPanel } from '@/features/ai/components/ChatPanel';
import { useFolderChrome } from '@/features/navigation/hooks/useFolderChrome';
import { useTheme } from '@/lib/theme';

const AiScreen = () => {
  const { t } = useTranslation();
  const theme = useTheme();
  const router = useRouter();

  useFolderChrome(
    <IconButton
      icon="Settings"
      label={t('ai.setup')}
      tone={theme.mutedForeground}
      onPress={() => router.push('/ai/setup')}
    />,
  );

  return (
    <Screen padded={false} edges={{ top: false, bottom: false }}>
      <ChatPanel />
    </Screen>
  );
};

export default AiScreen;
