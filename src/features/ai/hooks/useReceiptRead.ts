import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useToast } from '@/components/overlays/Toast';
import { readReady } from '@/features/ai/domain/choice';
import { readReceipt, receiptSystem } from '@/features/ai/domain/receipt';
import type { Receipt } from '@/features/ai/domain/receipt';
import { receiptPicture } from '@/features/ai/domain/receipt-picture';
import { photoAsPicture } from '@/features/attachments/domain/store';

const MOST_TOKENS = 1200;

export const useReceiptRead = () => {
  const { t } = useTranslation();
  const toast = useToast();
  const [reading, setReading] = useState(false);

  const ask = useCallback(
    async (uri: string): Promise<Receipt | null> => {
      const ready = await readReady();

      if (ready.kind !== 'ready') {
        toast(t('ai.needsKey'), 'error');
        return null;
      }

      const picture = await receiptPicture(uri).catch(() =>
        photoAsPicture(uri),
      );
      const said = picture
        ? await ready.choice.vendor.ask(ready.key, ready.choice.model, {
            system: receiptSystem(),
            user: t('transactions.receiptAsk'),
            maxTokens: MOST_TOKENS,
            picture,
          })
        : null;
      const receipt = said?.ok ? readReceipt(said.value) : null;

      if (!receipt) toast(t('transactions.receiptUnread'), 'error');

      return receipt;
    },
    [t, toast],
  );

  const read = useCallback(
    async (uri: string): Promise<Receipt | null> => {
      setReading(true);

      try {
        return await ask(uri);
      } finally {
        setReading(false);
      }
    },
    [ask],
  );

  return { reading, read };
};
