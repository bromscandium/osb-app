import { useEffect, useState } from 'react';

import type { Option } from '@/components/choice/OptionList';
import { Overlay } from '@/components/overlays/Overlay';
import { CorrectionForm } from '@/features/accounts/components/CorrectionForm';
import {
  amountOf,
  correctionDraft,
  type CorrectionDraft,
} from '@/features/accounts/domain/correction';
import {
  balanceWithout,
  updateCorrection,
  writeCorrection,
} from '@/lib/db/repositories/corrections';
import { fromMicros, microsFromRaw } from '@/lib/money';
import { useRatesStore } from '@/store/rates';
import { useFormattingStore } from '@/store/formatting';

interface Props {
  visible: boolean;
  accountId: string;
  currency: string;
  correctionId?: string | null;
  accounts?: readonly Option<string>[];
  onClose: () => void;
}

export const CorrectionOverlay = ({
  visible,
  accountId,
  currency,
  correctionId = null,
  accounts = [],
  onClose,
}: Props) => {
  const baseCurrency = useFormattingStore((state) => state.baseCurrency);
  const [base, setBase] = useState<number | null>(null);
  const [draft, setDraft] = useState<CorrectionDraft | null>(null);

  useEffect(() => {
    let alive = true;

    if (!visible) {
      const clear = setTimeout(() => {
        setBase(null);
        setDraft(null);
      }, 0);

      return () => {
        alive = false;
        clearTimeout(clear);
      };
    }

    void balanceWithout(accountId, correctionId).then((held) => {
      if (!alive) return;

      const balance = fromMicros(microsFromRaw(held));
      setBase(balance);
      setDraft({
        ...correctionDraft(accountId, currency, balance),
        id: correctionId,
      });
    });

    return () => {
      alive = false;
    };
  }, [visible, accountId, currency, correctionId]);

  const save = async (filled: CorrectionDraft) => {
    const delta = amountOf(filled.delta);
    if (delta === null) return;

    const values = {
      accountId: filled.accountId,
      currency: filled.currency,
      delta,
    };
    const table = useRatesStore.getState().table;

    if (filled.id)
      await updateCorrection(filled.id, values, table, baseCurrency);
    else await writeCorrection(values, table, baseCurrency);

    onClose();
  };

  return (
    <Overlay visible={visible} onClose={onClose}>
      {draft && base !== null ? (
        <CorrectionForm
          draft={draft}
          base={base}
          accounts={accounts}
          onSave={(filled) => void save(filled)}
        />
      ) : null}
    </Overlay>
  );
};
