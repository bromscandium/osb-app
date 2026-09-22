import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { useCurrencyOptions } from '@/hooks/useLedgerOptions';

import { SlideTabs } from '@/components/choice/SlideTabs';
import { SearchBar } from '@/components/choice/SearchBar';
import { DrawerScreen } from '@/components/layout/DrawerScreen';
import { useToast } from '@/components/overlays/Toast';
import { Text } from '@/components/ui/Text';
import { LAYOUT } from '@/config/spacing';
import {
  assetKinds,
  METALS,
  TRACKED_CRYPTO,
} from '@/features/rates/domain/assets';
import type { AssetKind } from '@/features/rates/domain/assets';
import { currencyName } from '@/features/rates/domain/currency-names';
import { FIAT_CODES, fiatName } from '@/features/rates/domain/fiat';
import { useFormattingStore } from '@/store/formatting';
import { useRatesStore } from '@/store/rates';
import { CurrencyList } from '@/features/rates/components/CurrencyList';
import { RefreshSection } from '@/features/rates/components/RefreshSection';
import type { RateDirection } from '@/features/rates/domain/direction';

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
  const options = useCurrencyOptions();

  const [kind, setKind] = useState<AssetKind>('fiat');
  const [direction, setDirection] = useState<RateDirection>('fromBase');
  const [query, setQuery] = useState('');

  const named = useMemo(
    () => new Map(options.map((option) => [option.value, option.hint])),
    [options],
  );

  const byKind = useMemo(() => {
    const rates = table?.rates ?? {};
    const needle = query.trim().toLowerCase();

    const codes = new Set([
      ...FIAT_CODES,
      ...Object.keys(rates),
      ...options.map((option) => option.value),
      baseCurrency,
    ]);

    const all = [...codes].map((code) => ({
      code,
      name:
        currencyName(code, i18n.language) ?? named.get(code) ?? fiatName(code),
      rate: rates[code],
      kind: kindOf(code),
    }));

    return assetKinds.map((one) =>
      all
        .filter((entry) => entry.kind === one)
        .filter(({ code, name }) =>
          needle
            ? `${code} ${name ?? ''}`.toLowerCase().includes(needle)
            : true,
        )
        .sort((a, b) => {
          if (a.code === baseCurrency) return -1;
          if (b.code === baseCurrency) return 1;

          return a.code.localeCompare(b.code);
        }),
    );
  }, [table, options, named, baseCurrency, query, i18n.language]);

  const updated = table
    ? t('rates.lastUpdated', {
        when: new Intl.DateTimeFormat(i18n.language, {
          dateStyle: 'medium',
          timeStyle: 'short',
        }).format(new Date(table.fetchedAt)),
      })
    : t('rates.never');

  const emptyTitle = (one: AssetKind) =>
    query.trim()
      ? t('common.noResults')
      : one === 'metal'
        ? t('currency.noMetals')
        : t('currency.noRates');

  return (
    <DrawerScreen padded={false} title={t('currency.title')}>
      <SlideTabs
        value={kind}
        onChange={setKind}
        tabs={assetKinds.map((value) => ({
          value,
          label: t(`currency.kinds.${value}`),
        }))}
        above={
          <View className={`gap-3 py-3 ${LAYOUT.screenX}`}>
            <SearchBar
              inline
              value={query}
              placeholder={t('common.search')}
              filterCount={0}
              filterLabel={t('rates.refresh')}
              filterIcon="RefreshCw"
              clearLabel={t('common.close')}
              onChange={setQuery}
              onOpenFilters={() => {
                if (refreshing) return;

                void refresh(baseCurrency)
                  .then(() => toast(t('rates.updated'), 'success'))
                  .catch(() => toast(t('rates.unavailable'), 'error'));
              }}
            />
          </View>
        }
      >
        {assetKinds.map((one, at) => (
          <CurrencyList
            key={one}
            rows={byKind[at] ?? []}
            baseCurrency={baseCurrency}
            direction={direction}
            emptyTitle={emptyTitle(one)}
            countKey={`${query}|${one}`}
            onPick={(code) => void setBaseCurrency(code)}
          />
        ))}
      </SlideTabs>

      <View className={`gap-2 pt-3 ${LAYOUT.screenX}`}>
        <RefreshSection direction={direction} onDirection={setDirection} />
        <Text variant="caption">{updated}</Text>
      </View>
    </DrawerScreen>
  );
};

export default CurrencyScreen;
