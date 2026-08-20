import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Segmented } from '@/components/choice/Segmented';
import { PickerField } from '@/components/fields/PickerField';
import { Section } from '@/components/rows/Section';
import {
  availableTimeZones,
  clockFormats,
  dateFormats,
  deviceTimeZone,
  formatDate,
  zoneClock,
  SYSTEM_TIME_ZONE,
} from '@/lib/time/display';
import { useFormattingStore } from '@/store/formatting';

const SAMPLE_DATE = new Date(2026, 2, 9);

export const FormatSections = () => {
  const { t, i18n } = useTranslation();

  const { clock, timeZone, dateFormat, setClock, setTimeZone, setDateFormat } =
    useFormattingStore();

  const dateFormatOptions = useMemo(
    () =>
      dateFormats.map((value) => ({
        value,
        label: t(`appearance.dateFormats.${value}`),
        hint: formatDate(SAMPLE_DATE, i18n.language, {
          clock: 'system',
          timeZone: SYSTEM_TIME_ZONE,
          dateFormat: value,
        }),
      })),
    [i18n.language, t],
  );

  const [now, setNow] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => setNow(Date.now()), 0);
    const beat = setInterval(() => setNow(Date.now()), 60_000);

    return () => {
      clearTimeout(timer);
      clearInterval(beat);
    };
  }, []);

  const timeZoneOptions = useMemo(() => {
    const at = now > 0 ? new Date(now) : null;

    const shown = (zone: string) =>
      at ? (zoneClock(zone, i18n.language, at, clock) ?? undefined) : undefined;

    return [
      {
        value: SYSTEM_TIME_ZONE,
        label: t('appearance.systemTimeZone'),
        hint: deviceTimeZone(),
        trailing: shown(SYSTEM_TIME_ZONE),
      },
      ...availableTimeZones().map((zone) => ({
        value: zone,
        label: zone,
        trailing: shown(zone),
      })),
    ];
  }, [t, i18n.language, clock, now]);

  return (
    <Section title={t('appearance.clock')} hint={t('appearance.clockHint')}>
      <Segmented
        value={clock}
        onChange={(value) => void setClock(value)}
        options={clockFormats.map((value) => ({
          value,
          label: t(`appearance.clocks.${value}`),
        }))}
      />

      <View className="pt-3">
        <PickerField
          label={t('appearance.dateFormat')}
          placeholder={t('appearance.dateFormat')}
          searchPlaceholder={t('common.search')}
          options={dateFormatOptions}
          value={dateFormat}
          onChange={(value) => void setDateFormat(value)}
        />
      </View>

      <View className="pt-3">
        <PickerField
          label={t('appearance.timeZone')}
          placeholder={t('appearance.timeZone')}
          searchPlaceholder={t('common.search')}
          options={timeZoneOptions}
          value={timeZone}
          onChange={(value) => void setTimeZone(value)}
        />
      </View>
    </Section>
  );
};
