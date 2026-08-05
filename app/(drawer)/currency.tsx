import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { CustomPickerField } from '@/components/customs/CustomPickerField';
import { Input } from '@/components/ui/input';
import { CustomSecretField } from '@/components/customs/CustomSecretField';
import { CustomSection } from '@/components/customs/CustomSection';
import { CustomSegmented } from '@/components/customs/CustomSegmented';
import { useToast } from '@/components/customs/CustomToast';
import { DrawerScreen } from '@/components/layout/drawer-screen';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { currencyOptions as toCurrencyOptions } from '@/features/data/currency-options';
import { currencyName } from '@/features/data/currency-names';
import { currencyListQuery } from '@/features/data/queries';
import {
  assetKinds,
  METALS,
  TRACKED_CRYPTO,
  type AssetKind,
} from '@/features/rates/assets';
import {
  fetchMetalRates,
  readMetalsKey,
  writeMetalsKey,
} from '@/features/rates/metals';
import { LAYOUT } from '@/lib/spacing';
import { usePreferencesStore } from '@/store/preferences';
import { useRatesStore } from '@/store/rates';

const CRYPTO_CODES = new Set(TRACKED_CRYPTO.map((asset) => asset.code));
const METAL_CODES = new Set(METALS.map((metal) => metal.code));

const kindOf = (code: string): AssetKind => {
  if (CRYPTO_CODES.has(code)) return 'crypto';
  if (METAL_CODES.has(code)) return 'metal';

  return 'fiat';
};

const CurrencyScreen = () => {
  const { t, i18n } = useTranslation();
  const toast = useToast();

  const baseCurrency = usePreferencesStore((state) => state.baseCurrency);
  const setBaseCurrency = usePreferencesStore((state) => state.setBaseCurrency);

  const { table, refreshing, refresh } = useRatesStore();
  const { data: currencyRows } = useLiveQuery(currencyListQuery);

  const [kind, setKind] = useState<AssetKind>('fiat');
  const [metalsKey, setMetalsKey] = useState('');
  const [checking, setChecking] = useState(false);
  const [query, setQuery] = useState('');

  const checkMetalsKey = async () => {
    setChecking(true);
    await writeMetalsKey(metalsKey);

    try {
      const rates = await fetchMetalRates(baseCurrency);

      toast(
        Object.keys(rates).length > 0
          ? t('currency.metalsKeyValid')
          : t('currency.metalsKeyInvalid'),
        Object.keys(rates).length > 0 ? 'success' : 'error',
      );
    } catch {
      toast(t('currency.metalsKeyInvalid'), 'error');
    } finally {
      setChecking(false);
    }
  };

  useEffect(() => {
    void readMetalsKey().then((stored) => setMetalsKey(stored ?? ''));
  }, []);

  const options = useMemo(
    () => toCurrencyOptions(currencyRows ?? [], i18n.language),
    [currencyRows, i18n.language],
  );

  const listed = useMemo(() => {
    if (!table) return [];

    const needle = query.trim().toLowerCase();

    return Object.entries(table.rates)
      .filter(([code]) => code !== table.base && kindOf(code) === kind)
      .filter(([code]) =>
        needle
          ? `${code} ${currencyName(code, i18n.language) ?? ''}`
              .toLowerCase()
              .includes(needle)
          : true,
      )
      .sort(([a], [b]) => a.localeCompare(b));
  }, [table, kind, query, i18n.language]);

  return (
    <DrawerScreen scroll className={LAYOUT.screen} title={t('currency.title')}>
      <View className="gap-4">
        <CustomSection
          title={t('currency.current')}
          hint={t('currency.currentHint')}
        >
          <Text variant="title">{baseCurrency}</Text>
          <Text variant="caption">
            {currencyName(baseCurrency, i18n.language) ?? baseCurrency}
          </Text>

          <View className="pt-3">
            <CustomPickerField
              label={t('currency.choose')}
              placeholder={t('currency.choose')}
              searchPlaceholder={t('common.search')}
              options={options}
              value={baseCurrency}
              onChange={(value) => void setBaseCurrency(value)}
            />
          </View>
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
                .then(() => toast(t('rates.updated'), 'success'))
                .catch(() => toast(t('rates.unavailable'), 'error'));
            }}
          />

          <CustomSegmented
            value={kind}
            onChange={setKind}
            options={assetKinds.map((value) => ({
              value,
              label: t(`currency.kinds.${value}`),
            }))}
          />

          {kind === 'metal' ? (
            <View className="gap-2">
              <Text variant="caption">{t('currency.metalsKeyHint')}</Text>
              <CustomSecretField
                revealLabel={t('security.reveal')}
                hideLabel={t('security.hide')}
                value={metalsKey}
                onChangeText={setMetalsKey}
                onBlur={() => void writeMetalsKey(metalsKey)}
                placeholder={t('currency.metalsKey')}
              />
              <Button
                variant="outline"
                disabled={checking || metalsKey.trim().length === 0}
                label={t('currency.metalsCheck')}
                onPress={() => void checkMetalsKey()}
              />
            </View>
          ) : null}

          <Input
            value={query}
            onChangeText={setQuery}
            placeholder={t('common.search')}
            autoCorrect={false}
          />

          {listed.length === 0 ? (
            <Text variant="caption">
              {kind === 'metal'
                ? t('currency.noMetals')
                : t('currency.noRates')}
            </Text>
          ) : (
            <View>
              {listed.map(([code, rate]) => (
                <View
                  key={code}
                  className={`flex-row items-center ${LAYOUT.rowY}`}
                >
                  <Text className="flex-1">{code}</Text>
                  <Text variant="caption">
                    {rate < 0.01 ? rate.toPrecision(4) : rate.toFixed(4)}
                  </Text>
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
