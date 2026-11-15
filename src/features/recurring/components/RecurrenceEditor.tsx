import { useState } from 'react';
import { View } from 'react-native';

import { useLedgerOptions } from '@/hooks/useLedgerOptions';
import { useTranslation } from 'react-i18next';
import { Stack } from '@/components/layout/Stack';

import { Field } from '@/components/fields/Field';
import { TimeField } from '@/components/fields/TimeField';
import { LAYOUT } from '@/config/spacing';
import { clockAt, daysBeforeFrom } from '../domain/reminders';
import { OverlayBody } from '@/components/overlays/OverlayBody';
import { Overlay } from '@/components/overlays/Overlay';
import { OverlayTitle } from '@/components/overlays/OverlayTitle';
import { useFormattingStore } from '@/store/formatting';
import { PickerField } from '@/components/fields/PickerField';
import { GridPickerField } from '@/components/fields/GridPickerField';
import { Segmented } from '@/components/choice/Segmented';
import { ToggleRow } from '@/components/rows/ToggleRow';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import {
  recurrenceFrequencies,
  type RecurrenceFrequency,
  type TransactionType,
} from '@/lib/db';
import type { RecurrenceValues } from '@/lib/db/repositories/recurrences';
import { templateAmount } from '@/lib/db/repositories/recurrences';

export interface RecurrenceDraft {
  id: string | null;
  type: TransactionType;
  amount: string;
  currency: string;
  accountId: string | null;
  categoryId: string | null;
  note: string;
  frequency: RecurrenceFrequency;
  interval: string;
  autoPost: boolean;
  startsOn: string;
  remindOn: boolean;
  remindDays: string;
  remindHour: number;
  remindMinute: number;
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
  const { t, i18n } = useTranslation();

  const baseCurrency = useFormattingStore((state) => state.baseCurrency);
  const [form, setForm] = useState<RecurrenceDraft>(draft);
  const [error, setError] = useState('');

  const [seeded, setSeeded] = useState(draft.id);
  if (seeded !== draft.id) {
    setSeeded(draft.id);
    setForm(draft);
    setError('');
  }

  const { accountOptions, accountSections, categorySections, currencyOptions } =
    useLedgerOptions({
      kind: form.type === 'income' ? 'income' : 'expense',
    });

  const submit = async () => {
    const amount = Number(form.amount.replace(',', '.'));
    const account = accountOptions.find(
      (option) => option.value === form.accountId,
    );

    if (!form.note.trim()) {
      setError(t('recurring.errors.name'));
      return;
    }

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
      remindOn: form.remindOn,
      remindDays: daysBeforeFrom(form.remindDays),
      remindHour: form.remindHour,
      remindMinute: form.remindMinute,
      template: {
        type: form.type,
        amount: templateAmount(amount, form.type),
        currency: form.currency || (account.hint ?? baseCurrency),
        accountId: account.value,
        counterAccountId: null,
        categoryId: form.categoryId,
        itemsLine: null,
        note: form.note.trim(),
      },
    });

    onClose();
  };

  return (
    <Overlay visible={visible} onClose={onClose}>
      <OverlayTitle>
        {form.id ? t('recurring.edit') : t('recurring.new')}
      </OverlayTitle>

      <OverlayBody>
        <Stack gap="field">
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
            quiet
            label={t('recurring.name')}
            value={form.note}
            onChangeText={(note) =>
              setForm((current) => ({ ...current, note }))
            }
          />

          <View className="flex-row gap-2">
            <View style={{ flex: 2 }}>
              <Field
                quiet
                label={t('transactions.amount')}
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
                value={form.currency || baseCurrency}
                onChange={(currency) =>
                  setForm((current) => ({ ...current, currency }))
                }
              />
            </View>
          </View>

          <GridPickerField
            label={t('transactions.account')}
            placeholder={t('transactions.account')}
            bare
            fallbackIcon="Wallet"
            sections={accountSections}
            value={form.accountId}
            onChange={(accountId) =>
              setForm((current) => ({
                ...current,
                accountId,
                currency:
                  accountOptions.find((option) => option.value === accountId)
                    ?.hint ?? current.currency,
              }))
            }
          />

          <GridPickerField
            label={t('transactions.category')}
            placeholder={t('transactions.category')}
            bare
            fallbackIcon="Shapes"
            sections={categorySections}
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

          <ToggleRow
            label={t('recurring.autoPost')}
            hint={t('recurring.autoPostHint')}
            value={form.autoPost}
            onValueChange={(autoPost) =>
              setForm((current) => ({ ...current, autoPost }))
            }
          />

          {form.autoPost ? null : (
            <ToggleRow
              label={t('recurring.reminder')}
              value={form.remindOn}
              onValueChange={(remindOn) =>
                setForm((current) => ({ ...current, remindOn }))
              }
            />
          )}

          {form.remindOn && !form.autoPost ? (
            <View className={`flex-row items-start ${LAYOUT.inlineGap}`}>
              <View className="flex-1">
                <Field
                  label={t('notifications.daysBefore')}
                  quiet
                  value={form.remindDays}
                  keyboardType="number-pad"
                  onChangeText={(remindDays) =>
                    setForm((current) => ({ ...current, remindDays }))
                  }
                />
              </View>

              <View className="flex-1">
                <TimeField
                  label={t('notifications.atTime')}
                  quiet
                  value={clockAt(form.remindHour, form.remindMinute)}
                  locale={i18n.language}
                  nowLabel={t('common.now')}
                  onChange={(iso) => {
                    const held = new Date(iso);

                    setForm((current) => ({
                      ...current,
                      remindHour: held.getHours(),
                      remindMinute: held.getMinutes(),
                    }));
                  }}
                />
              </View>
            </View>
          ) : null}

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
