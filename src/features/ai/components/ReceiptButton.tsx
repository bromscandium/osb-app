import ScanLine from 'lucide-react-native/icons/scan-line';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Loader } from '@/components/feedback/Loader';
import { useToast } from '@/components/overlays/Toast';
import { Button } from '@/components/ui/Button';
import { Overlay } from '@/components/overlays/Overlay';
import { OverlayTitle } from '@/components/overlays/OverlayTitle';
import { Stack } from '@/components/layout/Stack';
import { Text } from '@/components/ui/Text';
import { readReceipt, receiptSystem } from '@/features/ai/domain/receipt';
import type { Receipt } from '@/features/ai/domain/receipt';
import { readReady } from '@/features/ai/domain/choice';
import {
  photoAsPicture,
  pickPhoto,
  takePhoto,
} from '@/features/attachments/domain/store';
import { useTheme } from '@/lib/theme';

const MOST_TOKENS = 1200;

interface Props {
  onRead: (receipt: Receipt, uri: string) => void;
}

export const ReceiptButton = ({ onRead }: Props) => {
  const { t } = useTranslation();
  const theme = useTheme();
  const toast = useToast();

  const [busy, setBusy] = useState(false);
  const [asking, setAsking] = useState(false);

  const scan = async (shot: boolean) => {
    setAsking(false);

    const uri = shot ? await takePhoto() : await pickPhoto();

    if (!uri) {
      toast(t('transactions.noPhotoAccess'), 'info');
      return;
    }

    setBusy(true);

    try {
      const ready = await readReady();

      if (ready.kind !== 'ready') {
        toast(t('ai.needsKey'), 'error');
        return;
      }

      const picture = await photoAsPicture(uri);

      if (!picture) {
        toast(t('transactions.receiptUnread'), 'error');
        return;
      }

      const said = await ready.choice.vendor.ask(
        ready.key,
        ready.choice.model,
        {
          system: receiptSystem(),
          user: t('transactions.receiptAsk'),
          maxTokens: MOST_TOKENS,
          picture,
        },
      );

      const receipt = said.ok ? readReceipt(said.value) : null;

      if (!receipt) {
        toast(t('transactions.receiptUnread'), 'error');
        return;
      }

      onRead(receipt, uri);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Button variant="outline" disabled={busy} onPress={() => setAsking(true)}>
        {busy ? (
          <Loader size={18} />
        ) : (
          <ScanLine size={18} strokeWidth={2.2} color={theme.foreground} />
        )}

        <Text variant="label">{t('transactions.receiptButton')}</Text>
      </Button>

      <Overlay visible={asking} onClose={() => setAsking(false)}>
        <OverlayTitle>{t('transactions.receiptButton')}</OverlayTitle>

        <Stack gap="field">
          <Button
            label={t('transactions.receiptShoot')}
            onPress={() => void scan(true)}
          />

          <Button
            variant="outline"
            label={t('transactions.receiptPick')}
            onPress={() => void scan(false)}
          />

          <Button
            variant="ghost"
            label={t('common.cancel')}
            onPress={() => setAsking(false)}
          />
        </Stack>
      </Overlay>
    </>
  );
};
