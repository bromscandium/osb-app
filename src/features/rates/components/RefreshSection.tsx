import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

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

const EVERY_HOURS = 3;

const hours = [
  ANY_HOUR,
  ...Array.from(
    { length: HOURS_IN_DAY / EVERY_HOURS },
    (_, at) => at * EVERY_HOURS,
  ),
];

export const RefreshSection = () => {
  const { t, i18n } = useTranslation();

  const mode = useRatesStore((state) => state.mode);
  const hour = useRatesStore((state) => state.hour);
  const setMode = useRatesStore((state) => state.setMode);
  const setHour = useRatesStore((state) => state.setHour);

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
            <Text variant="label">{t('currency.refreshAt')}</Text>

            <View className="flex-row flex-wrap gap-2">
              {hours.map((value) => {
                const chosen = value === hour;

                return (
                  <Text
                    key={value}
                    variant="label"
                    tone={chosen ? 'primary' : 'muted'}
                    onPress={() => void setHour(value)}
                    className={`rounded-full border px-3 py-2 ${
                      chosen ? 'border-primary bg-secondary' : 'border-border'
                    }`}
                  >
                    {value === ANY_HOUR
                      ? t('currency.anyHour')
                      : hourLabel(value, i18n.language)}
                  </Text>
                );
              })}
            </View>

            <Text variant="caption">{t('currency.refreshAtHint')}</Text>
          </Stack>
        ) : null}
      </Stack>
    </Section>
  );
};
