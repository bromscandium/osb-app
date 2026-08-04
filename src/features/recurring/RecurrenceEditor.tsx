import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, useWindowDimensions, View } from 'react-native';

import { CustomField } from '@/components/customs/CustomField';
import { CustomOverlay } from '@/components/customs/CustomOverlay';
import { CustomPickerField } from '@/components/customs/CustomPickerField';
import { CustomSegmented } from '@/components/customs/CustomSegmented';
import { CustomToggleRow } from '@/components/customs/CustomToggleRow';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { accountListQuery } from '@/features/accounts/queries';
import { categoryListQuery } from '@/features/categories/queries';
import { categoryLabel } from '@/features/categories/system';
import { parentChoices } from '@/features/categories/tree';
import {
  recurrenceFrequencies,
  type RecurrenceFrequency,
  type TransactionType,
} from '@/lib/db';
import { LAYOUT } from '@/lib/spacing';
import type { RecurrenceValues } from './queries';
import { templateAmount } from './queries';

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
  const { height } = useWindowDimensions();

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
    () =>
      (accountRows ?? [])
        .filter((account) => !account.archived)
        .map((account) => ({
          value: account.id,
          label: account.name,
          hint: account.currency,
        })),
    [accountRows],
  );

  const categoryOptions = useMemo(
    () =>
      parentChoices(
        categoryRows ?? [],
        form.type === 'income' ? 'income' : 'expense',
      ).map((choice) => ({
        value: choice.id,
        label: categoryLabel(choice.id, choice.name, t),
      })),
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
    <CustomOverlay visible={visible} onClose={onClose}>
      <Text variant="heading" className="pb-3">
        {form.id ? t('recurring.edit') : t('recurring.new')}
      </Text>

      <ScrollView style={{ height: height * 0.5 }}>
        <View className={LAYOUT.fieldGap}>
          <CustomSegmented
            value={form.type}
            onChange={(type) =>
              setForm((current) => ({ ...current, type, categoryId: null }))
            }
            options={EDITABLE_TYPES.map((type) => ({
              value: type,
              label: t(`transactions.type.${type}`),
            }))}
          />

          <CustomField
            label={t('transactions.amount')}
            value={form.amount}
            keyboardType="decimal-pad"
            onChangeText={(amount) =>
              setForm((current) => ({ ...current, amount }))
            }
          />

          <CustomPickerField
            label={t('transactions.account')}
            placeholder={t('transactions.selectAccount')}
            searchPlaceholder={t('common.search')}
            options={accountOptions}
            value={form.accountId}
            onChange={(accountId) =>
              setForm((current) => ({ ...current, accountId }))
            }
          />

          <CustomPickerField
            label={t('transactions.category')}
            placeholder={t('transactions.selectCategory')}
            searchPlaceholder={t('common.search')}
            options={categoryOptions}
            value={form.categoryId}
            onChange={(categoryId) =>
              setForm((current) => ({ ...current, categoryId }))
            }
          />

          <CustomSegmented
            value={form.frequency}
            onChange={(frequency) =>
              setForm((current) => ({ ...current, frequency }))
            }
            options={recurrenceFrequencies.map((frequency) => ({
              value: frequency,
              label: t(`recurring.frequencies.${frequency}`),
            }))}
          />

          <CustomField
            label={t('recurring.interval')}
            value={form.interval}
            keyboardType="number-pad"
            onChangeText={(interval) =>
              setForm((current) => ({ ...current, interval }))
            }
          />

          <CustomField
            label={t('transactions.note')}
            value={form.note}
            onChangeText={(note) =>
              setForm((current) => ({ ...current, note }))
            }
          />

          <CustomToggleRow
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
      </ScrollView>
    </CustomOverlay>
  );
};
