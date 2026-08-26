import { useEffect, useState } from 'react';

import type { Option } from '@/components/choice/OptionList';
import { Overlay } from '@/components/overlays/Overlay';
import { CorrectionForm } from '@/features/accounts/components/CorrectionForm';
import {
  correctionDraft,
  deltaOf,
  openingMoved,
  type CorrectionDraft,
} from '@/features/accounts/domain/correction';
import { setOpeningBalance } from '@/lib/db/repositories/accounts';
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

interface Held {
  opening: number;
  movement: number;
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
  const [held, setHeld] = useState<Held | null>(null);
  const [draft, setDraft] = useState<CorrectionDraft | null>(null);

  useEffect(() => {
    let alive = true;

    if (!visible) {
      const clear = setTimeout(() => {
        setHeld(null);
        setDraft(null);
      }, 0);

      return () => {
        alive = false;
        clearTimeout(clear);
      };
    }

    void balanceWithout(accountId, correctionId).then((row) => {
      if (!alive) return;

      const opening = fromMicros(microsFromRaw(row.opening));
      const movement = fromMicros(microsFromRaw(row.movement));

      setHeld({ opening, movement });
      setDraft({
        ...correctionDraft(accountId, currency, opening, movement),
        id: correctionId,
      });
    });

    return () => {
      alive = false;
    };
  }, [visible, accountId, currency, correctionId]);

  const save = async (filled: CorrectionDraft, room: Held) => {
    const opening = openingMoved(filled, room.opening);
    if (opening !== null) await setOpeningBalance(filled.accountId, opening);

    const delta = deltaOf(filled, room.movement);

    if (delta !== null) {
      const values = {
        accountId: filled.accountId,
        currency: filled.currency,
        delta,
      };
      const table = useRatesStore.getState().table;

      if (filled.id)
        await updateCorrection(filled.id, values, table, baseCurrency);
      else await writeCorrection(values, table, baseCurrency);
    }

    onClose();
  };

  return (
    <Overlay visible={visible} onClose={onClose}>
      {draft && held ? (
        <CorrectionForm
          draft={draft}
          opening={held.opening}
          movement={held.movement}
          accounts={accounts}
          onSave={(filled) => void save(filled, held)}
        />
      ) : null}
    </Overlay>
  );
};
