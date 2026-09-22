import { useTranslation } from 'react-i18next';

import { Segmented } from '@/components/choice/Segmented';
import { Stack } from '@/components/layout/Stack';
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

export const RefreshSection = ({ direction, onDirection }: Props) => {
  const { t } = useTranslation();

  const baseCurrency = useFormattingStore((state) => state.baseCurrency);
  const mode = useRatesStore((state) => state.mode);
  const setMode = useRatesStore((state) => state.setMode);

  return (
    <Stack gap="field">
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
  );
};
