import { useCallback } from 'react';

import { useLiveData } from '@/hooks/useLiveData';
import {
  attachPhoto,
  attachmentsForQuery,
  detachPhoto,
  photoUri,
} from '@/features/attachments/domain/store';
import type { Photo } from '@/features/attachments/components/AttachmentStrip';

export const useAttachments = (transactionId: string) => {
  const { data } = useLiveData(
    () => attachmentsForQuery(transactionId),
    ['attachments'],
    [transactionId],
  );

  const add = useCallback(
    (uri: string) => void attachPhoto(transactionId, uri),
    [transactionId],
  );

  return {
    photos: (data ?? []).map((row) => ({ id: row.id, uri: photoUri(row.uri) })),
    add,
    remove: useCallback(
      (photo: Photo) => void detachPhoto(photo.id, photo.uri),
      [],
    ),
  };
};
