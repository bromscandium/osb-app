import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList } from 'react-native';

import { useCurrencyOptions } from '@/hooks/useLedgerOptions';

import { Segmented } from '@/components/choice/Segmented';
import { SearchBar } from '@/components/choice/SearchBar';
import { DrawerScreen } from '@/components/layout/DrawerScreen';
import { Stack } from '@/components/layout/Stack';
import { useToast } from '@/components/overlays/Toast';
import { SelectRow } from '@/components/rows/SelectRow';
import { EmptyState } from '@/components/states/EmptyState';
import { Text } from '@/components/ui/Text';
import { LAYOUT } from '@/config/spacing';
import {
  assetKinds,
  METALS,
  TRACKED_CRYPTO,
} from '@/features/rates/domain/assets';
import type { AssetKind } from '@/features/rates/domain/assets';
import { currencyName } from '@/features/rates/domain/currency-names';
import { useFormattingStore } from '@/store/formatting';
import { useRatesStore } from '@/store/rates';
import { MetalsKeyField } from '../components/MetalsKeyField';

const CRYPTO_CODES = new Set(TRACKED_CRYPTO.map((asset) => asset.code));
const METAL_CODES = new Set(METALS.map((metal) => metal.code));

const kindOf = (code: string): AssetKind => {
  if (CRYPTO_CODES.has(code)) return 'crypto';
  if (METAL_CODES.has(code)) return 'metal';

  return 'fiat';
};

const readable = (rate: number): string =>
  rate < 0.01 ? rate.toPrecision(4) : rate.toFixed(4);

const CurrencyScreen = () => {
  const { t, i18n } = useTranslation();
  const toast = useToast();

  const baseCurrency = useFormattingStore((state) => state.baseCurrency);
  const setBaseCurrency = useFormattingStore((state) => state.setBaseCurrency);

  const { table, refreshing, refresh } = useRatesStore();
  const options = useCurrencyOptions();

  const [kind, setKind] = useState<AssetKind>('fiat');
  const [query, setQuery] = useState('');

  const named = useMemo(
    () => new Map(options.map((option) => [option.value, option.hint])),
    [options],
  );

  const listed = useMemo(() => {
    const rates = table?.rates ?? {};
    const needle = query.trim().toLowerCase();

    const codes = new Set([
      ...Object.keys(rates),
      ...options.map((option) => option.value),
      baseCurrency,
    ]);

    return [...codes]
      .filter((code) => kindOf(code) === kind)
      .map((code) => ({
        code,
        name: named.get(code) ?? currencyName(code, i18n.language),
        rate: rates[code],
      }))
      .filter(({ code, name }) =>
        needle ? `${code} ${name ?? ''}`.toLowerCase().includes(needle) : true,
      )
      .sort((a, b) => a.code.localeCompare(b.code));
  }, [table, options, named, baseCurrency, kind, query, i18n.language]);

  const updated = table
    ? t('rates.lastUpdated', {
        when: new Intl.DateTimeFormat(i18n.language, {
          dateStyle: 'medium',
          timeStyle: 'short',
        }).format(new Date(table.fetchedAt)),
      })
    : t('rates.never');

  return (
    <DrawerScreen
      padded={false}
      title={t('currency.title')}
      headerBelow={
        <Segmented
          value={kind}
          onChange={setKind}
          options={assetKinds.map((value) => ({
            value,
            label: t(`currency.kinds.${value}`),
          }))}
        />
      }
    >
      {listed.length === 0 ? (
        <EmptyState
          icon="Coins"
          title={
            kind === 'metal' ? t('currency.noMetals') : t('currency.noRates')
          }
        />
      ) : (
        <FlatList
          data={listed}
          keyExtractor={(item) => item.code}
          contentContainerClassName={LAYOUT.listContent}
          ListHeaderComponent={
            <Stack gap="field" className="pb-2 pt-3">
              <Text variant="caption">{updated}</Text>
              {kind === 'metal' ? (
                <MetalsKeyField baseCurrency={baseCurrency} />
              ) : null}
            </Stack>
          }
          renderItem={({ item }) => (
            <SelectRow
              name={item.code}
              subtitle={item.name}
              trailing={item.rate === undefined ? null : readable(item.rate)}
              selected={item.code === baseCurrency}
              onPress={() => void setBaseCurrency(item.code)}
            />
          )}
        />
      )}

      <SearchBar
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
    </DrawerScreen>
  );
};

export default CurrencyScreen;
