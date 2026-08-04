import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, useWindowDimensions, View } from 'react-native';

import { CustomField } from '@/components/customs/CustomField';
import { CustomOverlay } from '@/components/customs/CustomOverlay';
import { CustomPickerField } from '@/components/customs/CustomPickerField';
import { CustomSegmented } from '@/components/customs/CustomSegmented';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { accountListQuery } from '@/features/accounts/queries';
import { categoryListQuery } from '@/features/categories/queries';
import { categoryLabel } from '@/features/categories/system';
import { parentChoices } from '@/features/categories/tree';
import { currencyListQuery } from '@/features/data/queries';
import { budgetPeriods, type BudgetPeriod } from '@/lib/db';
import { LAYOUT } from '@/lib/spacing';
import { usePreferencesStore } from '@/store/preferences';
import type { BudgetValues } from './queries';

const ALL_ACCOUNTS = '__all__';

export interface BudgetDraft {
  id: string | null;
  categoryId: string | null;
  accountId: string | null;
  amount: string;
  currency: string;
  period: BudgetPeriod;
}

interface Props {
  visible: boolean;
  draft: BudgetDraft;
  onClose: () => void;
  onSubmit: (values: BudgetValues) => Promise<void>;
  onDelete?: () => Promise<void>;
}

export const BudgetEditor = ({
  visible,
  draft,
  onClose,
  onSubmit,
  onDelete,
}: Props) => {
  const { t } = useTranslation();
  const { height } = useWindowDimensions();
  const baseCurrency = usePreferencesStore((state) => state.baseCurrency);

  const [form, setForm] = useState<BudgetDraft>(draft);
  const [error, setError] = useState('');

  const [seeded, setSeeded] = useState(draft.id);
  if (seeded !== draft.id) {
    setSeeded(draft.id);
    setForm(draft);
    setError('');
  }

  const { data: categoryRows } = useLiveQuery(categoryListQuery);
  const { data: currencyRows } = useLiveQuery(currencyListQuery);
  const { data: accountRows } = useLiveQuery(accountListQuery);

  const accountOptions = useMemo(
    () => [
      { value: ALL_ACCOUNTS, label: t('budgets.allAccounts'), hint: undefined },
      ...(accountRows ?? [])
        .filter((account) => !account.archived)
        .map((account) => ({
          value: account.id,
          label: account.name,
          hint: account.currency,
        })),
    ],
    [accountRows, t],
  );

  const categoryOptions = useMemo(
    () =>
      parentChoices(categoryRows ?? [], 'expense').map((choice) => ({
        value: choice.id,
        label: `${' '.repeat((choice.depth - 1) * 2)}${categoryLabel(choice.id, choice.name, t)}`,
      })),
    [categoryRows, t],
  );

  const currencyOptions = useMemo(
    () =>
      (currencyRows ?? []).map((row) => ({ value: row.code, label: row.code })),
    [currencyRows],
  );

  const submit = async () => {
    const amount = Number(form.amount.replace(',', '.'));

    if (!form.categoryId) {
      setError(t('budgets.errors.category'));
      return;
    }

    if (!Number.isFinite(amount) || amount <= 0) {
      setError(t('budgets.errors.amount'));
      return;
    }

    await onSubmit({
      categoryId: form.categoryId,
      accountId: form.accountId,
      amount,
      currency: form.currency || baseCurrency,
      period: form.period,
    });

    onClose();
  };

  return (
    <CustomOverlay visible={visible} onClose={onClose}>
      <Text variant="heading" className="pb-3">
        {form.id ? t('budgets.edit') : t('budgets.new')}
      </Text>

      <ScrollView style={{ height: height * 0.45 }}>
        <View className={LAYOUT.fieldGap}>
          <CustomSegmented
            value={form.period}
            onChange={(period) =>
              setForm((current) => ({ ...current, period }))
            }
            options={budgetPeriods.map((period) => ({
              value: period,
              label: t(`budgets.periods.${period}`),
            }))}
          />

          <CustomPickerField
            label={t('budgets.category')}
            placeholder={t('transactions.selectCategory')}
            searchPlaceholder={t('common.search')}
            options={categoryOptions}
            value={form.categoryId}
            onChange={(categoryId) =>
              setForm((current) => ({ ...current, categoryId }))
            }
          />

          <CustomPickerField
            label={t('budgets.account')}
            placeholder={t('budgets.allAccounts')}
            searchPlaceholder={t('common.search')}
            options={accountOptions}
            value={form.accountId ?? ALL_ACCOUNTS}
            onChange={(value) => {
              const accountId = value === ALL_ACCOUNTS ? null : value;
              const account = (accountRows ?? []).find(
                (row) => row.id === accountId,
              );

              setForm((current) => ({
                ...current,
                accountId,
                currency: account?.currency ?? current.currency,
              }));
            }}
          />

          <CustomField
            label={t('budgets.amount')}
            value={form.amount}
            keyboardType="decimal-pad"
            onChangeText={(amount) =>
              setForm((current) => ({ ...current, amount }))
            }
          />

          <CustomPickerField
            label={t('transactions.currency')}
            placeholder={t('transactions.currency')}
            searchPlaceholder={t('common.search')}
            options={currencyOptions}
            value={form.currency}
            onChange={(currency) =>
              setForm((current) => ({ ...current, currency }))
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
