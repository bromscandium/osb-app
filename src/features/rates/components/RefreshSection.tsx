import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Segmented } from '@/components/choice/Segmented';
import { CurrencyMark } from '@/components/icons/currency/CurrencyMark';
import { Stack } from '@/components/layout/Stack';
import { Section } from '@/components/rows/Section';
import { Text } from '@/components/ui/Text';
import {
  rateDirections,
  type RateDirection,
} from '@/features/rates/domain/direction';
import { useTheme } from '@/lib/theme';
import { rateModes, useRatesStore } from '@/store/rates';

interface Props {
  baseCurrency: string;
  direction: RateDirection;
  onDirection: (direction: RateDirection) => void;
}

export const RefreshSection = ({
  baseCurrency,
  direction,
  onDirection,
}: Props) => {
  const { t } = useTranslation();
  const theme = useTheme();

  const mode = useRatesStore((state) => state.mode);
  const setMode = useRatesStore((state) => state.setMode);

  return (
    <Section title={t('currency.current')}>
      <Stack gap="field">
        <View className="flex-row items-center gap-2">
          <CurrencyMark code={baseCurrency} color={theme.primary} size={22} />
          <Text variant="heading">{baseCurrency}</Text>
        </View>

        <Segmented
          value={mode}
          onChange={(value) => void setMode(value)}
          options={rateModes.map((value) => ({
            value,
            label: t(`currency.modes.${value}`),
          }))}
        />

        <Segmented
          value={direction}
          onChange={onDirection}
          options={rateDirections.map((value) => ({
            value,
            label: t(`currency.directions.${value}`, { code: baseCurrency }),
          }))}
        />
      </Stack>
    </Section>
  );
};
