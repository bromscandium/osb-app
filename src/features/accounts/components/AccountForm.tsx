import { useLiveQuery } from '@/lib/db/live';

import { useCurrencyOptions } from '@/hooks/useLedgerOptions';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Stack } from '@/components/layout/Stack';

import { ColorField } from '@/components/fields/ColorField';
import { FormActions } from '@/components/rows/FormActions';
import { Field } from '@/components/fields/Field';
import { IconField } from '@/components/fields/IconField';
import { GridPickerField } from '@/components/fields/GridPickerField';
import { PickerField } from '@/components/fields/PickerField';
import { typeLabel } from '@/features/accounts/domain/type-names';
import { Section } from '@/components/rows/Section';
import { ToggleRow } from '@/components/rows/ToggleRow';
import { parseAmountInput } from '@/lib/money';
import {
  iconChoices,
  ACCOUNT_ICON_NAMES,
  type IconName,
} from '@/components/icons/names';
import {
  colorForName,
  isEntityColor,
} from '@/features/appearance/domain/entity-colors';
import {
  accountTypeListQuery,
  type AccountValues,
} from '@/lib/db/repositories/accounts';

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
  onDelete?: () => void;
}

export const AccountForm = ({
  initial,
  submitLabel,
  onSubmit,
  onArchive,
  onRestore,
  onDelete,
}: Props) => {
  const { t } = useTranslation();
  const [form, setForm] = useState<AccountFormState>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const { data: typeRows } = useLiveQuery(accountTypeListQuery());
  const currencyOptions = useCurrencyOptions();

  const typeSections = useMemo(
    () => [
      {
        key: 'types',
        title: t('accounts.type'),
        data: (typeRows ?? []).map((type) => ({
          value: type.id,
          label: typeLabel(type.name, t),
          icon: type.icon,
          color: null,
        })),
      },
    ],
    [typeRows, t],
  );

  const update = <K extends keyof AccountFormState>(
    key: K,
    value: AccountFormState[K],
  ) => {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: '' }));
  };

  const typeId = form.typeId ?? typeSections[0]?.data[0]?.value ?? null;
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
    <Stack>
      <Section>
        <Stack gap="field">
          <Field
            label={t('accounts.name')}
            value={form.name}
            onChangeText={(value) => update('name', value)}
            error={errors.name}
          />

          <GridPickerField
            label={t('accounts.type')}
            placeholder={t('accounts.type')}
            sections={typeSections}
            value={typeId}
            onChange={(value) => update('typeId', value)}
            error={errors.typeId}
            fallbackIcon="Wallet"
          />

          <PickerField
            label={t('accounts.currency')}
            placeholder={t('accounts.currency')}
            searchPlaceholder={t('common.search')}
            options={currencyOptions}
            value={currency}
            onChange={(value) => update('currency', value)}
            error={errors.currency}
          />

          <IconField
            searchPlaceholder={t('common.search')}
            label={t('common.icon')}
            options={iconChoices(ACCOUNT_ICON_NAMES)}
            value={icon}
            color={color}
            onChange={(value) => update('icon', value)}
          />

          <ColorField
            label={t('common.color')}
            value={color}
            onChange={(value) => update('color', value)}
          />

          <Field
            label={t('accounts.openingBalance')}
            value={form.openingBalance}
            onChangeText={(value) => update('openingBalance', value)}
            keyboardType="numbers-and-punctuation"
            placeholder="0.00"
          />

          <ToggleRow
            label={t('accounts.hidden')}
            hint={t('accounts.hiddenHint')}
            value={form.hidden}
            onValueChange={(value) => update('hidden', value)}
          />
        </Stack>
      </Section>

      <FormActions
        submitLabel={submitLabel}
        onSubmit={() => void submit()}
        archived={initial.archived}
        archiveLabel={t('accounts.archive')}
        restoreLabel={t('common.restore')}
        deleteLabel={initial.archived ? t('common.delete') : undefined}
        onArchive={onArchive ? () => void onArchive() : undefined}
        onRestore={onRestore ? () => void onRestore() : undefined}
        onDelete={initial.archived ? onDelete : undefined}
      />
    </Stack>
  );
};
