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
import type { TranslationKey } from '@/lib/i18n/keys';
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
  bindSubmit?: (run: () => void) => void;
  actions?: boolean;
  footer?: React.ReactNode;
}

const DEFAULT_ICON: IconName = ACCOUNT_ICON_NAMES[0] ?? 'Wallet';

const firstChoice = (
  chosen: string | null,
  options: readonly { value: string }[] | undefined,
): string | null => chosen ?? options?.[0]?.value ?? null;

const colorOf = (form: AccountFormState) =>
  isEntityColor(form.color) ? form.color : colorForName(form.name || 'account');

const firstGap = (
  name: string,
  typeId: string | null,
  currency: string | null,
): readonly [keyof AccountFormState, TranslationKey] | undefined => {
  const gaps: readonly (readonly [
    boolean,
    keyof AccountFormState,
    TranslationKey,
  ])[] = [
    [!name.trim(), 'name', 'accounts.errors.name'],
    [!typeId, 'typeId', 'accounts.errors.type'],
    [!currency, 'currency', 'accounts.errors.currency'],
  ];
  const found = gaps.find(([missing]) => missing);

  return found ? [found[1], found[2]] : undefined;
};

interface ActionsProps {
  submitLabel: string;
  archived: boolean;
  onSubmit: () => void;
  onArchive?: () => Promise<void>;
  onRestore?: () => Promise<void>;
  onDelete?: () => void;
}

const AccountActions = ({
  submitLabel,
  archived,
  onSubmit,
  onArchive,
  onRestore,
  onDelete,
}: ActionsProps) => {
  const { t } = useTranslation();

  return (
    <FormActions
      submitLabel={submitLabel}
      onSubmit={onSubmit}
      archived={archived}
      archiveLabel={t('accounts.archive')}
      restoreLabel={t('common.restore')}
      deleteLabel={archived ? t('common.delete') : undefined}
      onArchive={onArchive ? () => void onArchive() : undefined}
      onRestore={onRestore ? () => void onRestore() : undefined}
      onDelete={archived ? onDelete : undefined}
    />
  );
};

export const AccountForm = ({
  initial,
  submitLabel,
  onSubmit,
  onArchive,
  onRestore,
  onDelete,
  bindSubmit,
  actions = true,
  footer,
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

  const typeId = firstChoice(form.typeId, typeSections[0]?.data);
  const currency = firstChoice(form.currency, currencyOptions);
  const color = colorOf(form);
  const icon = form.icon ?? DEFAULT_ICON;

  const submit = async () => {
    const gap = firstGap(form.name, typeId, currency);

    if (gap) {
      setErrors({ [gap[0]]: t(gap[1]) });
      return;
    }
    if (!typeId || !currency) return;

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

  bindSubmit?.(() => void submit());

  return (
    <Stack>
      <Section>
        <Stack gap="field">
          <Field
            label={t('accounts.name')}
            quiet
            value={form.name}
            onChangeText={(value) => update('name', value)}
            error={errors.name}
          />

          <GridPickerField
            label={t('accounts.type')}
            bare
            placeholder={t('accounts.type')}
            sections={typeSections}
            value={typeId}
            onChange={(value) => update('typeId', value)}
            error={errors.typeId}
            fallbackIcon="Wallet"
          />

          <PickerField
            label={t('accounts.currency')}
            quiet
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
            quiet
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

          <ToggleRow
            label={t('accounts.hidden')}
            hint={t('accounts.hiddenHint')}
            value={form.hidden}
            onValueChange={(value) => update('hidden', value)}
          />
        </Stack>
      </Section>

      {actions ? (
        <AccountActions
          submitLabel={submitLabel}
          archived={initial.archived}
          onSubmit={() => void submit()}
          onArchive={onArchive}
          onRestore={onRestore}
          onDelete={onDelete}
        />
      ) : null}

      {footer}
    </Stack>
  );
};
