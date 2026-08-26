import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { AmountField } from '@/components/fields/AmountField';
import { PickerField } from '@/components/fields/PickerField';
import type { Option } from '@/components/choice/OptionList';
import { OverlayTitle } from '@/components/overlays/OverlayTitle';
import { ToggleRow } from '@/components/rows/ToggleRow';
import { Button } from '@/components/ui/Button';
import {
  isWorthWriting,
  targetForOpening,
  type CorrectionDraft,
} from '@/features/accounts/domain/correction';

interface Props {
  draft: CorrectionDraft;
  opening: number;
  movement: number;
  counted: boolean;
  accounts: readonly Option<string>[];
  onSave: (draft: CorrectionDraft) => void;
}

export const CorrectionForm = ({
  draft,
  opening,
  movement,
  counted,
  accounts,
  onSave,
}: Props) => {
  const { t } = useTranslation();
  const [form, setForm] = useState(draft);

  const typedOpening = (next: string) =>
    setForm({
      ...form,
      opening: next,
      target: targetForOpening(next, movement) ?? form.target,
    });

  return (
    <View className="gap-3">
      <OverlayTitle>{t('accounts.correction')}</OverlayTitle>

      {accounts.length > 1 ? (
        <PickerField
          label={t('transactions.account')}
          placeholder={t('transactions.selectAccount')}
          value={form.accountId}
          options={accounts}
          onChange={(accountId) => setForm({ ...form, accountId })}
        />
      ) : null}

      <AmountField
        label={t('accounts.openingBalance')}
        value={form.opening}
        doneLabel={t('common.done')}
        clearLabel={t('common.clear')}
        onChange={typedOpening}
      />

      <AmountField
        label={t('accounts.actualBalance')}
        value={form.target}
        doneLabel={t('common.done')}
        clearLabel={t('common.clear')}
        onChange={(target) => setForm({ ...form, target })}
      />

      <ToggleRow
        label={t('transactions.counted')}
        value={form.counted}
        onValueChange={(counted) => setForm({ ...form, counted })}
      />

      <Button
        label={t('common.save')}
        disabled={!isWorthWriting(form, opening, movement, counted)}
        onPress={() => onSave(form)}
      />
    </View>
  );
};
