import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { CustomColorField } from '@/components/customs/CustomColorField';
import { CustomFormActions } from '@/components/customs/CustomFormActions';
import { CustomField } from '@/components/customs/CustomField';
import { CustomIconField } from '@/components/customs/CustomIconField';
import { CustomPickerField } from '@/components/customs/CustomPickerField';
import { CustomSection } from '@/components/customs/CustomSection';
import { CustomToggleRow } from '@/components/customs/CustomToggleRow';
import { currencyName } from '@/features/data/currency-names';
import { currencies, db } from '@/lib/db';
import { parseAmountInput } from '@/lib/money';
import {
  iconChoices,
  ACCOUNT_ICON_NAMES,
  type IconName,
} from '@/components/icons/names';
import {
  colorForName,
  isEntityColor,
} from '@/features/appearance/entity-colors';
import { accountTypeListQuery, type AccountValues } from './queries';

export interface AccountFormState {
  archived: boolean;
  name: string;
  typeId: string | null;
  currency: string | null;
  openingBalance: string;
  hidden: boolean;
  icon: IconName | null;
  color: string | null;
}

interface Props {
  initial: AccountFormState;
  submitLabel: string;
  onSubmit: (values: AccountValues) => Promise<void>;
  onArchive?: () => Promise<void>;
  onRestore?: () => Promise<void>;
}

export const AccountForm = ({
  initial,
  submitLabel,
  onSubmit,
  onArchive,
  onRestore,
}: Props) => {
  const { t, i18n } = useTranslation();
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
      [...(currencyRows ?? [])]
        .sort((a, b) => a.code.localeCompare(b.code))
        .map((currency) => ({
          value: currency.code,
          label: currency.code,
          hint:
            currencyName(currency.code, i18n.language) ??
            (currency.name === currency.code ? undefined : currency.name),
        })),
    [currencyRows, i18n.language],
  );

  const update = <K extends keyof AccountFormState>(
    key: K,
    value: AccountFormState[K],
  ) => {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: '' }));
  };

  const typeId = form.typeId ?? typeOptions[0]?.value ?? null;
  const currency = form.currency ?? currencyOptions[0]?.value ?? null;
  const color = isEntityColor(form.color)
    ? form.color
    : colorForName(form.name || 'account');
  const icon = form.icon ?? ACCOUNT_ICON_NAMES[0] ?? 'Wallet';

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
      icon,
      color,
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
            searchPlaceholder={t('common.search')}
            options={currencyOptions}
            value={currency}
            onChange={(value) => update('currency', value)}
            error={errors.currency}
          />

          <CustomIconField
            searchPlaceholder={t('common.search')}
            label={t('common.icon')}
            options={iconChoices(ACCOUNT_ICON_NAMES)}
            value={icon}
            color={color}
            onChange={(value) => update('icon', value)}
          />

          <CustomColorField
            label={t('common.color')}
            value={color}
            onChange={(value) => update('color', value)}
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

      <CustomFormActions
        submitLabel={submitLabel}
        onSubmit={() => void submit()}
        archived={initial.archived}
        archiveLabel={t('accounts.archive')}
        restoreLabel={t('common.restore')}
        onArchive={onArchive ? () => void onArchive() : undefined}
        onRestore={onRestore ? () => void onRestore() : undefined}
      />
    </View>
  );
};
