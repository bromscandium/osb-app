import { useTranslation } from 'react-i18next';

import { ColorField } from '@/components/fields/ColorField';
import { Section } from '@/components/rows/Section';
import { moneyRoles } from '@/features/appearance/domain/money-colors';
import type { TranslationKey } from '@/lib/i18n/keys';
import { useAppearanceStore } from '@/store/appearance';

const LABELS: Record<(typeof moneyRoles)[number], TranslationKey> = {
  income: 'transactions.type.income',
  expense: 'transactions.type.expense',
  transfer: 'transactions.type.transfer',
};

export const MoneyColorSection = () => {
  const { t } = useTranslation();
  const colors = useAppearanceStore((state) => state.moneyColors);
  const setMoneyColor = useAppearanceStore((state) => state.setMoneyColor);

  return (
    <Section
      title={t('appearance.moneyColors')}
      hint={t('appearance.moneyColorsHint')}
    >
      {moneyRoles.map((role) => (
        <ColorField
          key={role}
          label={t(LABELS[role])}
          value={colors[role] ?? ''}
          clearLabel={t('appearance.moneyColorDefault')}
          onClear={() => void setMoneyColor(role, null)}
          onChange={(color) => void setMoneyColor(role, color)}
        />
      ))}
    </Section>
  );
};
