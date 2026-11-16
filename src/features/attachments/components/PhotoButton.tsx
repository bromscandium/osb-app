import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Loader } from '@/components/feedback/Loader';
import { Stack } from '@/components/layout/Stack';
import { ToggleRow } from '@/components/rows/ToggleRow';
import { Overlay } from '@/components/overlays/Overlay';
import { useToast } from '@/components/overlays/Toast';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { useReceiptRead } from '@/features/ai/hooks/useReceiptRead';
import type { Receipt } from '@/features/ai/domain/receipt';
import { AttachmentStrip } from '@/features/attachments/components/AttachmentStrip';
import type { Photo } from '@/features/attachments/components/AttachmentStrip';
import { pickPhoto, takePhoto } from '@/features/attachments/domain/store';
import { useTheme } from '@/lib/theme';
import { useTransactionPrefs } from '@/store/transaction-prefs';
import { useSquare } from '@/hooks/useSquare';
import { View } from 'react-native';

interface Props {
  photos: readonly Photo[];
  onAdd: (uri: string) => void;
  onRemove: (photo: Photo) => void;
  onRead?: (receipt: Receipt, uri: string) => void;
}

const CountBadge = ({ count }: { count: number }) => {
  const theme = useTheme();
  const square = useSquare();
  const side = square(22).height;

  if (count === 0) return null;

  return (
    <View
      pointerEvents="none"
      className="absolute items-center justify-center rounded-full px-1"
      style={{
        top: -side / 3,
        right: -side / 3,
        minWidth: side,
        height: side,
        backgroundColor: theme.primary,
      }}
    >
      <Text variant="caption" tone="onPrimary">
        {count}
      </Text>
    </View>
  );
};

export const PhotoButton = ({ photos, onAdd, onRemove, onRead }: Props) => {
  const { t } = useTranslation();
  const toast = useToast();
  const { reading, read } = useReceiptRead();

  const [open, setOpen] = useState(false);
  const scanFirst = useTransactionPrefs((state) => state.scanReceipts);
  const [scan, setScan] = useState(scanFirst);

  const add = async (shot: boolean) => {
    const uri = shot ? await takePhoto() : await pickPhoto();

    if (!uri) {
      toast(t('transactions.noPhotoAccess'), 'info');
      return;
    }

    onAdd(uri);

    if (!scan || !onRead) return;

    setOpen(false);
    const receipt = await read(uri);
    if (receipt) onRead(receipt, uri);
  };

  return (
    <>
      <View>
        <Button
          variant="outline"
          disabled={reading}
          onPress={() => {
            setScan(scanFirst);
            setOpen(true);
          }}
        >
          {reading ? (
            <Loader size={18} />
          ) : (
            <Text variant="label" numberOfLines={1}>
              {t('transactions.addPhoto')}
            </Text>
          )}
        </Button>

        <CountBadge count={photos.length} />
      </View>

      <Overlay visible={open} onClose={() => setOpen(false)}>
        <Stack gap="field">
          {onRead ? (
            <ToggleRow
              label={t('transactions.receiptButton')}
              value={scan}
              onValueChange={setScan}
            />
          ) : null}

          <Button
            label={t('transactions.receiptPick')}
            onPress={() => void add(false)}
          />

          <Button
            variant="outline"
            label={t('transactions.receiptShoot')}
            onPress={() => void add(true)}
          />

          {photos.length > 0 ? (
            <AttachmentStrip photos={photos} onRemove={onRemove} />
          ) : null}
        </Stack>
      </Overlay>
    </>
  );
};
