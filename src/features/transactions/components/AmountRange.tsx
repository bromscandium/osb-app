import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Stack } from '@/components/layout/Stack';
import { Text } from '@/components/ui/Text';
import { AmountBoundField } from './AmountBoundField';

interface Props {
  min: number | null;
  max: number | null;
  onChange: (range: { min: number | null; max: number | null }) => void;
}

export const AmountRange = ({ min, max, onChange }: Props) => {
  const { t } = useTranslation();

  return (
    <Stack gap="inline">
      <Text variant="label" tone="muted">
        {t('transactions.amountRange')}
      </Text>
      <View className="flex-row gap-2">
        <View className="flex-1">
          <AmountBoundField
            placeholder={t('transactions.minAmount')}
            value={min}
            onChange={(next) => onChange({ min: next, max })}
          />
        </View>
        <View className="flex-1">
          <AmountBoundField
            placeholder={t('transactions.maxAmount')}
            value={max}
            onChange={(next) => onChange({ min, max: next })}
          />
        </View>
      </View>
    </Stack>
  );
};
