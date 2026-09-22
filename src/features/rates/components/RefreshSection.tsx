import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Stack } from '@/components/layout/Stack';
import { Section } from '@/components/rows/Section';
import { Choice } from '@/components/ui/Choice';
import { Press } from '@/components/ui/Press';
import { Text } from '@/components/ui/Text';
import {
  rateDirections,
  type RateDirection,
} from '@/features/rates/domain/direction';
import { useFormattingStore } from '@/store/formatting';
import { rateModes, useRatesStore } from '@/store/rates';

interface Props {
  direction: RateDirection;
  onDirection: (direction: RateDirection) => void;
}

interface RowProps {
  label: string;
  checked: boolean;
  onPress: () => void;
}

const PickRow = ({ label, checked, onPress }: RowProps) => (
  <Press
    accessibilityRole="checkbox"
    accessibilityLabel={label}
    accessibilityState={{ checked }}
    onPress={onPress}
    className="flex-row items-center gap-3 py-1"
  >
    <Text variant="label" className="flex-1">
      {label}
    </Text>
    <Choice checked={checked} />
  </Press>
);

export const RefreshSection = ({ direction, onDirection }: Props) => {
  const { t } = useTranslation();

  const baseCurrency = useFormattingStore((state) => state.baseCurrency);
  const mode = useRatesStore((state) => state.mode);
  const setMode = useRatesStore((state) => state.setMode);

  return (
    <Section>
      <Stack gap="inline">
        <View className="gap-1">
          {rateModes.map((value) => (
            <PickRow
              key={value}
              label={t(`currency.modes.${value}`)}
              checked={mode === value}
              onPress={() => void setMode(value)}
            />
          ))}
        </View>

        <View className="gap-1 border-t border-border pt-2">
          {rateDirections.map((value) => (
            <PickRow
              key={value}
              label={t(`currency.directions.${value}`, { code: baseCurrency })}
              checked={direction === value}
              onPress={() => onDirection(value)}
            />
          ))}
        </View>
      </Stack>
    </Section>
  );
};
