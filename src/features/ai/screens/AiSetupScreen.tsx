import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Confirm } from '@/components/overlays/Confirm';
import { Screen } from '@/components/layout/Screen';
import { Stack } from '@/components/layout/Stack';
import { Button } from '@/components/ui/Button';
import { VendorSection } from '@/features/ai/components/VendorSection';
import { useChatStore } from '@/store/chat';

const AiSetupScreen = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const [clearing, setClearing] = useState(false);
  const clear = useChatStore((state) => state.clear);
  const anyMessages = useChatStore((state) => state.messages.length > 0);

  return (
    <Screen scroll back title={t('ai.setup')}>
      <Confirm
        visible={clearing}
        destructive
        title={t('ai.clearChat')}
        hint={t('ai.clearChatHint')}
        confirmLabel={t('common.delete')}
        cancelLabel={t('common.cancel')}
        onCancel={() => setClearing(false)}
        onConfirm={() => {
          setClearing(false);
          void clear();
        }}
      />

      <Stack>
        <VendorSection />

        <Button
          variant="outline"
          label={t('settings.faq')}
          onPress={() => router.push('/faq/ai')}
        />

        <Button
          variant="destructive"
          label={t('ai.clearChat')}
          disabled={!anyMessages}
          onPress={() => setClearing(true)}
        />
      </Stack>
    </Screen>
  );
};

export default AiSetupScreen;
