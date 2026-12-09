import { useTranslation } from 'react-i18next';

import { Screen } from '@/components/layout/Screen';
import { Stack } from '@/components/layout/Stack';
import { AssistantPrefs } from '@/features/ai/components/AssistantPrefs';
import { ClearChat } from '@/features/ai/components/ClearChat';
import { VendorSection } from '@/features/ai/components/VendorSection';

const AiSetupScreen = () => {
  const { t } = useTranslation();

  return (
    <Screen scroll back title={t('settings.ai')}>
      <Stack>
        <VendorSection />
        <AssistantPrefs />
        <ClearChat />
      </Stack>
    </Screen>
  );
};

export default AiSetupScreen;
