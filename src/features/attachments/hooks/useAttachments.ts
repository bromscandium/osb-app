import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';

import { useToast } from '@/components/overlays/Toast';
import { useLiveData } from '@/hooks/useLiveData';
import {
  attachPhoto,
  attachmentsForQuery,
  detachPhoto,
  pickPhoto,
} from '@/features/attachments/domain/store';
import type { Photo } from '@/features/attachments/components/AttachmentStrip';

export const useAttachments = (transactionId: string) => {
  const { t } = useTranslation();
  const toast = useToast();

  const { data } = useLiveData(
    () => attachmentsForQuery(transactionId),
    ['attachments'],
    [transactionId],
  );

  const add = useCallback(async () => {
    const uri = await pickPhoto();

    if (!uri) {
      toast(t('transactions.noPhotoAccess'), 'info');
      return;
    }

    await attachPhoto(transactionId, uri);
  }, [transactionId, toast, t]);

  return {
    photos: (data ?? []).map((row) => ({ id: row.id, uri: row.uri })),
    add: () => void add(),
    remove: useCallback(
      (photo: Photo) => void detachPhoto(photo.id, photo.uri),
      [],
    ),
  };
};
