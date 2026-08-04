import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { CustomPickerField } from '@/components/customs/CustomPickerField';
import { CustomSection } from '@/components/customs/CustomSection';
import { useToast } from '@/components/customs/CustomToast';
import { DrawerScreen } from '@/components/layout/drawer-screen';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { currencyListQuery } from '@/features/data/queries';
import { LAYOUT } from '@/lib/spacing';
import { usePreferencesStore } from '@/store/preferences';
import { useRatesStore } from '@/store/rates';

const CurrencyScreen = () => {
  const { t, i18n } = useTranslation();
  const toast = useToast();

  const baseCurrency = usePreferencesStore((state) => state.baseCurrency);
  const setBaseCurrency = usePreferencesStore((state) => state.setBaseCurrency);

  const { table, refreshing, refresh } = useRatesStore();
  const { data: currencyRows } = useLiveQuery(currencyListQuery);

  const options = useMemo(
    () =>
      [...(currencyRows ?? [])]
        .sort((a, b) => a.code.localeCompare(b.code))
        .map((row) => ({
          value: row.code,
          label: row.code,
          hint: row.name === row.code ? undefined : row.name,
        })),
    [currencyRows],
  );

  const listed = useMemo(() => {
    if (!table) return [];

    return Object.entries(table.rates)
      .filter(([code]) => code !== table.base)
      .sort(([a], [b]) => a.localeCompare(b));
  }, [table]);

  return (
    <DrawerScreen scroll className={LAYOUT.screen} title={t('currency.title')}>
      <View className="gap-4">
        <CustomSection title={t('currency.current')}>
          <Text variant="title">{baseCurrency}</Text>

          <CustomPickerField
            label={t('currency.choose')}
            placeholder={t('currency.choose')}
            searchPlaceholder={t('common.search')}
            options={options}
            value={baseCurrency}
            onChange={(value) => void setBaseCurrency(value)}
          />
        </CustomSection>

        <CustomSection
          title={t('currency.ratesTitle', { code: baseCurrency })}
          hint={
            table
              ? t('rates.lastUpdated', {
                  when: new Intl.DateTimeFormat(i18n.language, {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  }).format(new Date(table.fetchedAt)),
                })
              : t('rates.never')
          }
        >
          <Button
            variant="outline"
            disabled={refreshing}
            label={t('rates.refresh')}
            onPress={() => {
              void refresh(baseCurrency)
                .then(() => toast(t('rates.updated')))
                .catch(() => toast(t('rates.unavailable'), 'destructive'));
            }}
          />

          {listed.length === 0 ? (
            <Text variant="caption">{t('currency.noRates')}</Text>
          ) : (
            <View className="pt-1">
              {listed.map(([code, rate]) => (
                <View
                  key={code}
                  className={`flex-row items-center ${LAYOUT.rowY}`}
                >
                  <Text className="flex-1">{code}</Text>
                  <Text variant="caption">{rate.toFixed(4)}</Text>
                </View>
              ))}
            </View>
          )}
        </CustomSection>
      </View>
    </DrawerScreen>
  );
};

export default CurrencyScreen;
