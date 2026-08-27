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
  setCorrectionCounted,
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
  opening: number;
  movement: number;
  counted?: boolean;
  correctionId?: string | null;
  accounts?: readonly Option<string>[];
  onClose: () => void;
}

export const CorrectionOverlay = ({
  visible,
  accountId,
  currency,
  opening,
  movement,
  counted = true,
  correctionId = null,
  accounts = [],
  onClose,
}: Props) => {
  const baseCurrency = useFormattingStore((state) => state.baseCurrency);

  const held = {
    opening: fromMicros(microsFromRaw(opening)),
    movement: fromMicros(microsFromRaw(movement)),
  };

  const draft: CorrectionDraft = {
    ...correctionDraft(accountId, currency, held.opening, held.movement),
    counted,
    id: correctionId,
  };

  const save = async (filled: CorrectionDraft) => {
    const moved = openingMoved(filled, held.opening);
    if (moved !== null) await setOpeningBalance(filled.accountId, moved);

    const delta = deltaOf(filled, held.movement);

    if (delta !== null) {
      const values = {
        accountId: filled.accountId,
        currency: filled.currency,
        delta,
        counted: filled.counted,
      };
      const table = useRatesStore.getState().table;

      if (filled.id)
        await updateCorrection(filled.id, values, table, baseCurrency);
      else await writeCorrection(values, table, baseCurrency);
    } else if (filled.id && filled.counted !== counted) {
      await setCorrectionCounted(filled.id, filled.counted);
    }

    onClose();
  };

  return (
    <Overlay visible={visible} onClose={onClose}>
      {visible ? (
        <CorrectionForm
          key={`${draft.opening}:${draft.target}`}
          draft={draft}
          opening={held.opening}
          movement={held.movement}
          counted={counted}
          accounts={accounts}
          onSave={(filled) => void save(filled)}
        />
      ) : null}
    </Overlay>
  );
};
