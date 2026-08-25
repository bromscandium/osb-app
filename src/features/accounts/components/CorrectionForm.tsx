import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { AmountField } from '@/components/fields/AmountField';
import { PickerField } from '@/components/fields/PickerField';
import type { Option } from '@/components/choice/OptionList';
import { Icon } from '@/components/icons/Icon';
import { OverlayTitle } from '@/components/overlays/OverlayTitle';
import { Button } from '@/components/ui/Button';
import { useTheme } from '@/lib/theme';
import {
  deltaFor,
  isWorthWriting,
  targetFor,
  type CorrectionDraft,
} from '@/features/accounts/domain/correction';

interface Props {
  draft: CorrectionDraft;
  base: number;
  accounts: readonly Option<string>[];
  onSave: (draft: CorrectionDraft) => void;
}

export const CorrectionForm = ({ draft, base, accounts, onSave }: Props) => {
  const { t } = useTranslation();
  const theme = useTheme();
  const [form, setForm] = useState(draft);

  const typedTarget = (target: string) =>
    setForm({ ...form, target, delta: deltaFor(target, base) ?? form.delta });

  const typedDelta = (delta: string) =>
    setForm({ ...form, delta, target: targetFor(delta, base) ?? form.target });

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
        label={t('accounts.actualBalance')}
        value={form.target}
        doneLabel={t('common.done')}
        clearLabel={t('common.clear')}
        leading={<Icon name="Scale" size={18} color={theme.mutedForeground} />}
        onChange={typedTarget}
      />

      <AmountField
        label={t('accounts.difference')}
        value={form.delta}
        doneLabel={t('common.done')}
        clearLabel={t('common.clear')}
        onChange={typedDelta}
      />

      <Button
        label={t('common.save')}
        disabled={!isWorthWriting(form)}
        onPress={() => onSave(form)}
      />
    </View>
  );
};
