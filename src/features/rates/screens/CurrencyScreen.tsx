import { useMemo, useState } from 'react';
import { HelpButton } from '@/features/help/components/HelpButton';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { useCurrencyOptions } from '@/hooks/useLedgerOptions';

import { Segmented } from '@/components/choice/Segmented';
import { CurrencyMark } from '@/components/icons/currency/CurrencyMark';
import { SearchBar } from '@/components/choice/SearchBar';
import { ListFooterLoader } from '@/components/feedback/ListFooterLoader';
import { ScreenList } from '@/components/layout/ScreenList';
import { DrawerScreen } from '@/components/layout/DrawerScreen';
import { useToast } from '@/components/overlays/Toast';
import { SelectRow } from '@/components/rows/SelectRow';
import { EmptyState } from '@/components/states/EmptyState';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/lib/theme';
import {
  assetKinds,
  METALS,
  TRACKED_CRYPTO,
} from '@/features/rates/domain/assets';
import type { AssetKind } from '@/features/rates/domain/assets';
import { currencyName } from '@/features/rates/domain/currency-names';
import { FIAT_CODES, fiatName } from '@/features/rates/domain/fiat';
import { useVisibleCount } from '@/hooks/useVisibleCount';
import { useFormattingStore } from '@/store/formatting';
import { useRatesStore } from '@/store/rates';
import { RefreshSection } from '@/features/rates/components/RefreshSection';
import {
  shownRate,
  type RateDirection,
} from '@/features/rates/domain/direction';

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
  const theme = useTheme();

  const baseCurrency = useFormattingStore((state) => state.baseCurrency);
  const setBaseCurrency = useFormattingStore((state) => state.setBaseCurrency);

  const { table, refreshing, refresh } = useRatesStore();
  const options = useCurrencyOptions();

  const [kind, setKind] = useState<AssetKind>('fiat');
  const [direction, setDirection] = useState<RateDirection>('fromBase');
  const [query, setQuery] = useState('');

  const { shown, showMore } = useVisibleCount(`${query}|${kind}`);

  const named = useMemo(
    () => new Map(options.map((option) => [option.value, option.hint])),
    [options],
  );

  const listed = useMemo(() => {
    const rates = table?.rates ?? {};
    const needle = query.trim().toLowerCase();

    const codes = new Set([
      ...FIAT_CODES,
      ...Object.keys(rates),
      ...options.map((option) => option.value),
      baseCurrency,
    ]);

    return [...codes]
      .filter((code) => kindOf(code) === kind)
      .map((code) => ({
        code,
        name:
          currencyName(code, i18n.language) ??
          named.get(code) ??
          fiatName(code),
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
      action={<HelpButton section="currency" />}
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
      <ScreenList
        data={listed.slice(0, shown)}
        contentContainerStyle={
          listed.length === 0 ? { flexGrow: 1 } : undefined
        }
        keyExtractor={(item) => item.code}
        initialNumToRender={12}
        maxToRenderPerBatch={12}
        windowSize={7}
        removeClippedSubviews
        onEndReachedThreshold={0.4}
        onEndReached={showMore}
        ListFooterComponent={
          <ListFooterLoader visible={listed.length > shown} />
        }
        ListHeaderComponent={
          <View className="gap-2 pb-2 pt-3">
            <RefreshSection
              baseCurrency={baseCurrency}
              direction={direction}
              onDirection={setDirection}
            />
            <Text variant="caption">{updated}</Text>
          </View>
        }
        renderItem={({ item }) => (
          <SelectRow
            name={item.code}
            leading={<CurrencyMark code={item.code} color={theme.primary} />}
            trailing={
              item.rate === undefined
                ? null
                : readable(shownRate(item.rate, direction))
            }
            selected={item.code === baseCurrency}
            onPress={() => void setBaseCurrency(item.code)}
          />
        )}
        ListEmptyComponent={
          <EmptyState
            icon="Coins"
            title={
              query.trim()
                ? t('common.noResults')
                : kind === 'metal'
                  ? t('currency.noMetals')
                  : t('currency.noRates')
            }
          />
        }
      />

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
