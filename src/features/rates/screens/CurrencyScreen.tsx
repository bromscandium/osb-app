import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Segmented } from '@/components/choice/Segmented';
import { PickerField } from '@/components/fields/PickerField';
import { DrawerScreen } from '@/components/layout/DrawerScreen';
import { Stack } from '@/components/layout/Stack';
import { useToast } from '@/components/overlays/Toast';
import { Section } from '@/components/rows/Section';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import {
  assetKinds,
  METALS,
  TRACKED_CRYPTO,
} from '@/features/rates/domain/assets';
import type { AssetKind } from '@/features/rates/domain/assets';
import { currencyOptions as toCurrencyOptions } from '@/features/rates/domain/currency-options';
import { currencyListQuery } from '@/lib/db/repositories/currencies';
import { useFormattingStore } from '@/store/formatting';
import { useRatesStore } from '@/store/rates';
import { MetalsKeyField } from '../components/MetalsKeyField';
import { RateList } from '../components/RateList';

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

  const baseCurrency = useFormattingStore((state) => state.baseCurrency);
  const setBaseCurrency = useFormattingStore((state) => state.setBaseCurrency);

  const { table, refreshing, refresh } = useRatesStore();
  const { data: currencyRows } = useLiveQuery(currencyListQuery);

  const [kind, setKind] = useState<AssetKind>('fiat');
  const [query, setQuery] = useState('');

  const options = useMemo(
    () => toCurrencyOptions(currencyRows ?? [], i18n.language),
    [currencyRows, i18n.language],
  );

  const listed = useMemo(() => {
    const entries = Object.entries(table?.rates ?? {});
    const needle = query.trim().toLowerCase();

    return entries
      .filter(([code]) => kindOf(code) === kind)
      .filter(([code]) => (needle ? code.toLowerCase().includes(needle) : true))
      .sort(([a], [b]) => a.localeCompare(b));
  }, [table, kind, query]);

  const updated = table
    ? t('rates.lastUpdated', {
        when: new Intl.DateTimeFormat(i18n.language, {
          dateStyle: 'medium',
          timeStyle: 'short',
        }).format(new Date(table.fetchedAt)),
      })
    : t('rates.never');

  return (
    <DrawerScreen scroll title={t('currency.title')}>
      <Stack>
        <Section title={t('currency.current')} hint={t('currency.currentHint')}>
          <PickerField
            label={t('currency.choose')}
            placeholder={t('currency.choose')}
            searchPlaceholder={t('common.search')}
            options={options}
            value={baseCurrency}
            onChange={(value) => void setBaseCurrency(value)}
          />
        </Section>

        <Section
          title={t('currency.ratesTitle', { code: baseCurrency })}
          hint={updated}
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

          <Segmented
            value={kind}
            onChange={setKind}
            options={assetKinds.map((value) => ({
              value,
              label: t(`currency.kinds.${value}`),
            }))}
          />

          {kind === 'metal' ? (
            <MetalsKeyField baseCurrency={baseCurrency} />
          ) : null}

          <Input
            value={query}
            onChangeText={setQuery}
            placeholder={t('common.search')}
            autoCorrect={false}
          />

          <RateList
            rates={listed}
            emptyHint={
              kind === 'metal' ? t('currency.noMetals') : t('currency.noRates')
            }
          />
        </Section>
      </Stack>
    </DrawerScreen>
  );
};

export default CurrencyScreen;
