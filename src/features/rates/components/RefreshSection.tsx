import { useTranslation } from 'react-i18next';

import { Segmented } from '@/components/choice/Segmented';
import { TimeField } from '@/components/fields/TimeField';
import { Stack } from '@/components/layout/Stack';
import { Section } from '@/components/rows/Section';
import { ToggleRow } from '@/components/rows/ToggleRow';
import { Text } from '@/components/ui/Text';
import {
  ANY_TIME,
  atTime,
  isAnyTime,
  timeFrom,
} from '@/features/rates/domain/refresh-hour';
import { rateModes, useRatesStore } from '@/store/rates';

const NOON = 12;

export const RefreshSection = () => {
  const { t, i18n } = useTranslation();

  const mode = useRatesStore((state) => state.mode);
  const time = useRatesStore((state) => state.time);
  const setMode = useRatesStore((state) => state.setMode);
  const setTime = useRatesStore((state) => state.setTime);

  const any = isAnyTime(time);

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
            <ToggleRow
              label={t('currency.atAChosenTime')}
              hint={t('currency.anyHourHint')}
              value={!any}
              onValueChange={(wanted) =>
                void setTime(wanted ? { hour: NOON, minute: 0 } : ANY_TIME)
              }
            />

            {any ? null : (
              <TimeField
                label={t('currency.refreshAt')}
                value={atTime(time).toISOString()}
                locale={i18n.language}
                nowLabel={t('common.now')}
                closeLabel={t('common.close')}
                saveLabel={t('common.save')}
                onChange={(stamp) => void setTime(timeFrom(stamp))}
              />
            )}

            <Text variant="caption">{t('currency.refreshAtHint')}</Text>
          </Stack>
        ) : null}
      </Stack>
    </Section>
  );
};
