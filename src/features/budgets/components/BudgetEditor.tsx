import { useState } from 'react';

import { useLedgerOptions } from '@/hooks/useLedgerOptions';
import { useTranslation } from 'react-i18next';
import { Stack } from '@/components/layout/Stack';

import { Field } from '@/components/fields/Field';
import { OverlayBody } from '@/components/overlays/OverlayBody';
import { Overlay } from '@/components/overlays/Overlay';
import { OverlayTitle } from '@/components/overlays/OverlayTitle';
import type { OptionSection } from '@/components/choice/OptionList';
import { GridPickerField } from '@/components/fields/GridPickerField';
import { PickerField } from '@/components/fields/PickerField';
import { Segmented } from '@/components/choice/Segmented';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { budgetPeriods, type BudgetPeriod } from '@/lib/db';
import { useFormattingStore } from '@/store/formatting';
import type { BudgetValues } from '@/lib/db/repositories/budgets';
import { View } from 'react-native';
import { CalendarField } from '@/components/fields/CalendarField';
import { ToggleRow } from '@/components/rows/ToggleRow';
import { todayIso } from '@/lib/time';

const ALL_ACCOUNTS = '__all__';
const ALL_CATEGORIES = '__every__';

const withEvery = <T extends string>(
  sections: readonly OptionSection<T>[],
  value: string,
  label: string,
  icon: string,
): OptionSection<string>[] => [
  { key: value, title: label, icon, data: [{ value, label, icon }] },
  ...sections,
];

export interface BudgetDraft {
  id: string | null;
  name: string;
  categoryId: string | null;
  accountId: string | null;
  amount: string;
  currency: string;
  period: BudgetPeriod;
  startsOn: string;
  endsOn: string | null;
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
  const { t, i18n } = useTranslation();
  const baseCurrency = useFormattingStore((state) => state.baseCurrency);

  const [form, setForm] = useState<BudgetDraft>(draft);
  const [error, setError] = useState('');

  const [seeded, setSeeded] = useState(draft.id);
  if (seeded !== draft.id) {
    setSeeded(draft.id);
    setForm(draft);
    setError('');
  }

  const { accountOptions, accountSections, categorySections, currencyOptions } =
    useLedgerOptions({
      kind: 'expense',
      anyValue: ALL_ACCOUNTS,
      anyLabel: t('budgets.allAccounts'),
    });

  const submit = async () => {
    const amount = Number(form.amount.replace(',', '.'));

    if (!form.name.trim()) {
      setError(t('budgets.errors.name'));
      return;
    }

    if (!Number.isFinite(amount) || amount <= 0) {
      setError(t('budgets.errors.amount'));
      return;
    }

    await onSubmit({
      name: form.name.trim(),
      categoryId: form.categoryId,
      accountId: form.accountId,
      amount,
      currency: form.currency || baseCurrency,
      period: form.period,
      startsOn: form.startsOn,
      endsOn: form.endsOn,
    });

    onClose();
  };

  return (
    <Overlay visible={visible} onClose={onClose}>
      <OverlayTitle>
        {form.id ? t('budgets.edit') : t('budgets.new')}
      </OverlayTitle>

      <OverlayBody>
        <Stack gap="field">
          <Field
            quiet
            label={t('budgets.name')}
            value={form.name}
            onChangeText={(name) =>
              setForm((current) => ({ ...current, name }))
            }
          />

          <Stack gap="inline">
            <Text variant="label" tone="muted">
              {t('budgets.limit')}
            </Text>

            <View className="flex-row gap-2">
              <View style={{ flex: 2 }}>
                <Field
                  quiet
                  label={t('budgets.amount')}
                  value={form.amount}
                  keyboardType="decimal-pad"
                  onChangeText={(amount) =>
                    setForm((current) => ({ ...current, amount }))
                  }
                />
              </View>

              <View className="flex-1">
                <PickerField
                  quiet
                  label={t('transactions.currency')}
                  placeholder={t('transactions.currency')}
                  options={currencyOptions}
                  value={form.currency}
                  onChange={(currency) =>
                    setForm((current) => ({ ...current, currency }))
                  }
                />
              </View>
            </View>
          </Stack>

          <GridPickerField
            label={t('budgets.category')}
            placeholder={t('budgets.category')}
            bare
            fallbackIcon="Shapes"
            sections={withEvery(
              categorySections,
              ALL_CATEGORIES,
              t('budgets.allCategories'),
              'Shapes',
            )}
            value={form.categoryId ?? ALL_CATEGORIES}
            onChange={(value) =>
              setForm((current) => ({
                ...current,
                categoryId: value === ALL_CATEGORIES ? null : value,
              }))
            }
          />

          <GridPickerField
            label={t('budgets.account')}
            placeholder={t('budgets.allAccounts')}
            bare
            fallbackIcon="Wallet"
            sections={withEvery(
              accountSections,
              ALL_ACCOUNTS,
              t('budgets.allAccounts'),
              'Wallet',
            )}
            value={form.accountId ?? ALL_ACCOUNTS}
            onChange={(value) => {
              const accountId = value === ALL_ACCOUNTS ? null : value;
              const account = accountOptions.find(
                (option) => option.value === accountId,
              );

              setForm((current) => ({
                ...current,
                accountId,
                currency: account?.hint ?? current.currency,
              }));
            }}
          />

          <ToggleRow
            label={t('budgets.runsBetween')}
            value={form.endsOn !== null}
            onValueChange={(value) =>
              setForm((current) => ({
                ...current,
                endsOn: value ? todayIso() : null,
              }))
            }
          />

          {form.endsOn !== null ? (
            <View className="flex-row gap-2">
              <View className="flex-1">
                <CalendarField
                  quiet
                  short
                  label={t('budgets.startsOn')}
                  value={form.startsOn}
                  locale={i18n.language}
                  todayLabel={t('common.today')}
                  onChange={(startsOn) =>
                    setForm((current) => ({ ...current, startsOn }))
                  }
                />
              </View>

              <View className="flex-1">
                <CalendarField
                  quiet
                  short
                  label={t('budgets.endsOn')}
                  value={form.endsOn}
                  locale={i18n.language}
                  todayLabel={t('common.today')}
                  onChange={(endsOn) =>
                    setForm((current) => ({ ...current, endsOn }))
                  }
                />
              </View>
            </View>
          ) : (
            <Segmented
              value={form.period}
              onChange={(period) =>
                setForm((current) => ({ ...current, period }))
              }
              options={budgetPeriods.map((period) => ({
                value: period,
                label: t(`budgets.periods.${period}`),
              }))}
            />
          )}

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
        </Stack>
      </OverlayBody>
    </Overlay>
  );
};
