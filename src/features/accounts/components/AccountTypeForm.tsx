import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Segmented } from '@/components/choice/Segmented';
import { Field } from '@/components/fields/Field';
import { IconField } from '@/components/fields/IconField';
import { OverlayTitle } from '@/components/overlays/OverlayTitle';
import { ToggleRow } from '@/components/rows/ToggleRow';
import { Button } from '@/components/ui/Button';
import {
  ACCOUNT_ICON_NAMES,
  asIconName,
  iconChoices,
} from '@/components/icons/names';
import { accountGroups } from '@/lib/db/schema/account-types';
import { useTheme } from '@/lib/theme';
import type { AccountTypeDraft } from '@/features/accounts/domain/type-draft';

const GROUP_LABELS = {
  asset: 'accounts.assets',
  liability: 'accounts.liabilities',
  unaccounted: 'accounts.unaccounted',
} as const;

interface Props {
  draft: AccountTypeDraft;
  onSave: (draft: AccountTypeDraft) => void;
  onDelete: (draft: AccountTypeDraft) => void;
}

export const AccountTypeForm = ({ draft, onSave, onDelete }: Props) => {
  const { t } = useTranslation();
  const theme = useTheme();
  const [form, setForm] = useState(draft);

  return (
    <View className="gap-3">
      <OverlayTitle>{t('accounts.type')}</OverlayTitle>

      <Segmented
        value={form.group}
        onChange={(group) => setForm({ ...form, group })}
        options={accountGroups.map((group) => ({
          value: group,
          label: t(GROUP_LABELS[group]),
        }))}
      />

      <Field
        quiet
        label={t('accounts.name')}
        value={form.name}
        onChangeText={(name) => setForm({ ...form, name })}
      />

      <IconField
        quiet
        label={t('common.icon')}
        searchPlaceholder={t('common.search')}
        options={iconChoices(ACCOUNT_ICON_NAMES)}
        value={form.icon}
        color={theme.primary}
        onChange={(icon) => setForm({ ...form, icon: asIconName(icon) })}
      />

      <ToggleRow
        label={t('cashFlow.title')}
        value={form.spendable}
        onValueChange={(spendable) => setForm({ ...form, spendable })}
      />

      <View className="flex-row gap-2">
        {form.id ? (
          <View className="flex-1">
            <Button
              variant="destructive"
              label={t('common.delete')}
              onPress={() => onDelete(form)}
            />
          </View>
        ) : null}
        <View className="flex-1">
          <Button
            label={t('common.save')}
            disabled={form.name.trim().length === 0}
            onPress={() => onSave(form)}
          />
        </View>
      </View>
    </View>
  );
};
