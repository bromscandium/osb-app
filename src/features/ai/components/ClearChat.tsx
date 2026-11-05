import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Confirm } from '@/components/overlays/Confirm';
import { Button } from '@/components/ui/Button';
import { useChatStore } from '@/store/chat';

export const ClearChat = () => {
  const { t } = useTranslation();
  const [clearing, setClearing] = useState(false);
  const clear = useChatStore((state) => state.clear);
  const anyMessages = useChatStore((state) => state.messages.length > 0);

  return (
    <>
      <Confirm
        visible={clearing}
        destructive
        onCancel={() => setClearing(false)}
        onConfirm={() => {
          setClearing(false);
          void clear();
        }}
      />

      <Button
        variant="destructive"
        label={t('ai.clearChat')}
        disabled={!anyMessages}
        onPress={() => setClearing(true)}
      />
    </>
  );
};
