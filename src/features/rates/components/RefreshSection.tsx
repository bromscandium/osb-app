import { useTranslation } from 'react-i18next';

import { PickerField } from '@/components/fields/PickerField';
import { Segmented } from '@/components/choice/Segmented';
import { Stack } from '@/components/layout/Stack';
import { Section } from '@/components/rows/Section';
import { Text } from '@/components/ui/Text';
import {
  ANY_HOUR,
  HOURS_IN_DAY,
  hourLabel,
} from '@/features/rates/domain/refresh-hour';
import { rateModes, useRatesStore } from '@/store/rates';

const ANY = 'any';

export const RefreshSection = () => {
  const { t, i18n } = useTranslation();

  const mode = useRatesStore((state) => state.mode);
  const hour = useRatesStore((state) => state.hour);
  const setMode = useRatesStore((state) => state.setMode);
  const setHour = useRatesStore((state) => state.setHour);

  const options = [
    { value: ANY, label: t('currency.anyHour') },
    ...Array.from({ length: HOURS_IN_DAY }, (_, at) => ({
      value: String(at),
      label: hourLabel(at, i18n.language),
    })),
  ];

  return (
    <Section
      title={t('currency.refreshTitle')}
      hint={t('currency.refreshHint')}
    >
      <Stack gap="field">
        <Segmented
          value={mode}
          onChange={(value) => void setMode(value)}
          options={rateModes.map((value) => ({
            value,
            label: t(`currency.modes.${value}`),
          }))}
        />

        {mode === 'daily' ? (
          <Stack gap="inline">
            <PickerField
              label={t('currency.refreshAt')}
              placeholder={t('currency.anyHour')}
              options={options}
              value={hour === ANY_HOUR ? ANY : String(hour)}
              onChange={(value) =>
                void setHour(value === ANY ? ANY_HOUR : Number(value))
              }
            />

            <Text variant="caption">{t('currency.refreshAtHint')}</Text>
          </Stack>
        ) : null}
      </Stack>
    </Section>
  );
};
