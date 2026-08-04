import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { CustomField } from '@/components/customs/CustomField';
import { CustomPickerField } from '@/components/customs/CustomPickerField';
import { CustomSection } from '@/components/customs/CustomSection';
import { CustomToggleRow } from '@/components/customs/CustomToggleRow';
import { Button } from '@/components/ui/button';
import { currencies, db } from '@/lib/db';
import { parseAmountInput } from '@/lib/money';
import { accountTypeListQuery, type AccountValues } from './queries';

export interface AccountFormState {
  name: string;
  typeId: string | null;
  currency: string | null;
  openingBalance: string;
  hidden: boolean;
}

interface Props {
  initial: AccountFormState;
  submitLabel: string;
  onSubmit: (values: AccountValues) => Promise<void>;
  onArchive?: () => Promise<void>;
}

export const AccountForm = ({
  initial,
  submitLabel,
  onSubmit,
  onArchive,
}: Props) => {
  const { t } = useTranslation();
  const [form, setForm] = useState<AccountFormState>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const { data: typeRows } = useLiveQuery(accountTypeListQuery);
  const { data: currencyRows } = useLiveQuery(db.select().from(currencies));

  const typeOptions = useMemo(
    () =>
      (typeRows ?? []).map((type) => ({
        value: type.id,
        label: type.name,
        hint: type.group,
      })),
    [typeRows],
  );

  const currencyOptions = useMemo(
    () =>
      (currencyRows ?? []).map((currency) => ({
        value: currency.code,
        label: currency.code,
        hint: currency.name,
      })),
    [currencyRows],
  );

  const update = <K extends keyof AccountFormState>(
    key: K,
    value: AccountFormState[K],
  ) => {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: '' }));
  };

  // Derived rather than synced into state: the first option stands in until
  // something is chosen, so the form is never stuck with nothing selectable,
  // which is what an empty lookup table used to produce.
  const typeId = form.typeId ?? typeOptions[0]?.value ?? null;
  const currency = form.currency ?? currencyOptions[0]?.value ?? null;

  const submit = async () => {
    if (!form.name.trim()) {
      setErrors({ name: t('accounts.errors.name') });
      return;
    }
    if (!typeId) {
      setErrors({ typeId: t('accounts.errors.type') });
      return;
    }
    if (!currency) {
      setErrors({ currency: t('accounts.errors.currency') });
      return;
    }

    await onSubmit({
      name: form.name,
      typeId,
      currency,
      openingBalance: parseAmountInput(form.openingBalance) ?? 0,
      hidden: form.hidden,
    });
  };

  return (
    <View className="gap-4">
      <CustomSection>
        <View className="gap-3">
          <CustomField
            label={t('accounts.name')}
            value={form.name}
            onChangeText={(value) => update('name', value)}
            error={errors.name}
          />

          <CustomPickerField
            label={t('accounts.type')}
            placeholder={t('accounts.type')}
            options={typeOptions}
            value={typeId}
            onChange={(value) => update('typeId', value)}
            error={errors.typeId}
          />

          <CustomPickerField
            label={t('accounts.currency')}
            placeholder={t('accounts.currency')}
            options={currencyOptions}
            value={currency}
            onChange={(value) => update('currency', value)}
            error={errors.currency}
          />

          <CustomField
            label={t('accounts.openingBalance')}
            value={form.openingBalance}
            onChangeText={(value) => update('openingBalance', value)}
            keyboardType="numbers-and-punctuation"
            placeholder="0.00"
          />

          <CustomToggleRow
            label={t('accounts.hidden')}
            hint={t('accounts.hiddenHint')}
            value={form.hidden}
            onValueChange={(value) => update('hidden', value)}
          />
        </View>
      </CustomSection>

      <View className="gap-2">
        <Button label={submitLabel} onPress={() => void submit()} />
        {onArchive ? (
          <Button
            variant="destructive"
            label={t('accounts.archive')}
            onPress={() => void onArchive()}
          />
        ) : null}
      </View>
    </View>
  );
};
