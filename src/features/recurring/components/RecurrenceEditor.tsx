import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Field } from '@/components/fields/Field';
import { OverlayBody } from '@/components/overlays/OverlayBody';
import { Overlay } from '@/components/overlays/Overlay';
import { PickerField } from '@/components/fields/PickerField';
import { Segmented } from '@/components/choice/Segmented';
import { ToggleRow } from '@/components/rows/ToggleRow';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { accountListQuery } from '@/lib/db/repositories/accounts';
import { categoryListQuery } from '@/lib/db/repositories/categories';
import { accountOptions as toAccountOptions } from '@/features/accounts/domain/options';
import { categoryLabel } from '@/features/categories/domain/system';
import { categoryOptions as toCategoryOptions } from '@/features/categories/domain/tree';
import {
  recurrenceFrequencies,
  type RecurrenceFrequency,
  type TransactionType,
} from '@/lib/db';
import { LAYOUT } from '@/config/spacing';
import type { RecurrenceValues } from '@/lib/db/repositories/recurrences';
import { templateAmount } from '@/lib/db/repositories/recurrences';

export interface RecurrenceDraft {
  id: string | null;
  type: TransactionType;
  amount: string;
  accountId: string | null;
  categoryId: string | null;
  note: string;
  frequency: RecurrenceFrequency;
  interval: string;
  autoPost: boolean;
  startsOn: string;
}

interface Props {
  visible: boolean;
  draft: RecurrenceDraft;
  onClose: () => void;
  onSubmit: (values: RecurrenceValues) => Promise<void>;
  onDelete?: () => Promise<void>;
}

const EDITABLE_TYPES: TransactionType[] = ['expense', 'income'];

export const RecurrenceEditor = ({
  visible,
  draft,
  onClose,
  onSubmit,
  onDelete,
}: Props) => {
  const { t } = useTranslation();

  const [form, setForm] = useState<RecurrenceDraft>(draft);
  const [error, setError] = useState('');

  const [seeded, setSeeded] = useState(draft.id);
  if (seeded !== draft.id) {
    setSeeded(draft.id);
    setForm(draft);
    setError('');
  }

  const { data: accountRows } = useLiveQuery(accountListQuery);
  const { data: categoryRows } = useLiveQuery(categoryListQuery);

  const accountOptions = useMemo(
    () => toAccountOptions(accountRows ?? []),
    [accountRows],
  );

  const categoryOptions = useMemo(
    () =>
      toCategoryOptions(
        categoryRows ?? [],
        form.type === 'income' ? 'income' : 'expense',
        (id, name) => categoryLabel(id, name, t),
      ),
    [categoryRows, form.type, t],
  );

  const submit = async () => {
    const amount = Number(form.amount.replace(',', '.'));
    const account = (accountRows ?? []).find(
      (row) => row.id === form.accountId,
    );

    if (!account) {
      setError(t('recurring.errors.account'));
      return;
    }

    if (!Number.isFinite(amount) || amount <= 0) {
      setError(t('recurring.errors.amount'));
      return;
    }

    await onSubmit({
      frequency: form.frequency,
      interval: Math.max(1, Number(form.interval) || 1),
      autoPost: form.autoPost,
      startsOn: form.startsOn,
      template: {
        type: form.type,
        amount: templateAmount(amount, form.type),
        currency: account.currency,
        accountId: account.id,
        counterAccountId: null,
        categoryId: form.categoryId,
        payeeId: null,
        note: form.note || null,
      },
    });

    onClose();
  };

  return (
    <Overlay visible={visible} onClose={onClose}>
      <Text variant="heading" className="pb-3">
        {form.id ? t('recurring.edit') : t('recurring.new')}
      </Text>

      <OverlayBody>
        <View className={LAYOUT.fieldGap}>
          <Segmented
            value={form.type}
            onChange={(type) =>
              setForm((current) => ({ ...current, type, categoryId: null }))
            }
            options={EDITABLE_TYPES.map((type) => ({
              value: type,
              label: t(`transactions.type.${type}`),
            }))}
          />

          <Field
            label={t('transactions.amount')}
            value={form.amount}
            keyboardType="decimal-pad"
            onChangeText={(amount) =>
              setForm((current) => ({ ...current, amount }))
            }
          />

          <PickerField
            label={t('transactions.account')}
            placeholder={t('transactions.selectAccount')}
            searchPlaceholder={t('common.search')}
            options={accountOptions}
            value={form.accountId}
            onChange={(accountId) =>
              setForm((current) => ({ ...current, accountId }))
            }
          />

          <PickerField
            label={t('transactions.category')}
            placeholder={t('transactions.selectCategory')}
            searchPlaceholder={t('common.search')}
            options={categoryOptions}
            value={form.categoryId}
            onChange={(categoryId) =>
              setForm((current) => ({ ...current, categoryId }))
            }
          />

          <Segmented
            value={form.frequency}
            onChange={(frequency) =>
              setForm((current) => ({ ...current, frequency }))
            }
            options={recurrenceFrequencies.map((frequency) => ({
              value: frequency,
              label: t(`recurring.frequencies.${frequency}`),
            }))}
          />

          <Field
            label={t('recurring.interval')}
            value={form.interval}
            keyboardType="number-pad"
            onChangeText={(interval) =>
              setForm((current) => ({ ...current, interval }))
            }
          />

          <Field
            label={t('transactions.note')}
            value={form.note}
            onChangeText={(note) =>
              setForm((current) => ({ ...current, note }))
            }
          />

          <ToggleRow
            label={t('recurring.autoPost')}
            hint={t('recurring.autoPostHint')}
            value={form.autoPost}
            onValueChange={(autoPost) =>
              setForm((current) => ({ ...current, autoPost }))
            }
          />

          {error ? (
            <Text variant="caption" tone="destructive">
              {error}
            </Text>
          ) : null}

          <Button label={t('common.save')} onPress={() => void submit()} />

          {onDelete ? (
            <Button
              variant="destructive"
              label={t('common.delete')}
              onPress={() => void onDelete().then(onClose)}
            />
          ) : null}
        </View>
      </OverlayBody>
    </Overlay>
  );
};
