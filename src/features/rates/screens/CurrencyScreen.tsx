import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { useLiveData } from '@/hooks/useLiveData';
import { currencyUseQuery } from '@/lib/db/repositories/transactions';
import { frequentCodes } from '@/features/rates/domain/currency-picks';
import { useCurrencyOptions } from '@/hooks/useLedgerOptions';

import { Loader } from '@/components/feedback/Loader';
import { SlideTabs } from '@/components/choice/SlideTabs';
import { SearchBar } from '@/components/choice/SearchBar';
import { DrawerScreen } from '@/components/layout/DrawerScreen';
import { useToast } from '@/components/overlays/Toast';
import { LAYOUT } from '@/config/spacing';
import { assetKinds, kindOf } from '@/features/rates/domain/assets';
import type { AssetKind } from '@/features/rates/domain/assets';
import { currencyName } from '@/features/rates/domain/currency-names';
import { FIAT_CODES, fiatName } from '@/features/rates/domain/fiat';
import { useFormattingStore } from '@/store/formatting';
import { useRatesStore } from '@/store/rates';
import { CurrencyList } from '@/features/rates/components/CurrencyList';
import { OwnRateField } from '@/features/rates/components/OwnRateField';
import { ApiKeyField } from '@/features/settings/components/ApiKeyField';
import { KEY_SLOTS, type KeySlot } from '@/features/settings/domain/api-keys';

const slot = (id: string): KeySlot => {
  const found = KEY_SLOTS.find((one) => one.id === id);
  if (!found) throw new Error(`No key slot ${id}`);

  return found;
};

const KEY_FOR: Record<AssetKind, KeySlot> = {
  fiat: slot('rates.fiat'),
  crypto: slot('rates.crypto'),
  metal: slot('rates.metalsApiKey'),
};

const CurrencyScreen = () => {
  const { t, i18n } = useTranslation();
  const toast = useToast();

  const baseCurrency = useFormattingStore((state) => state.baseCurrency);
  const setBaseCurrency = useFormattingStore((state) => state.setBaseCurrency);

  const { table, refreshing, refresh } = useRatesStore();
  const options = useCurrencyOptions();

  const { data: used } = useLiveData(
    () => currencyUseQuery(),
    ['transactions'],
  );

  const [kind, setKind] = useState<AssetKind>('fiat');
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

  const frequentByKind = useMemo(
    () =>
      assetKinds.map((one, at) => {
        const rows = byKind[at] ?? [];
        if (query.trim()) return [];
        const byCode = new Map(rows.map((entry) => [entry.code, entry]));

        return frequentCodes(
          (used ?? []).map((entry) => entry.currency),
          new Set(byCode.keys()),
          one,
        ).flatMap((code) => byCode.get(code) ?? []);
      }),
    [byKind, used, query],
  );

  const emptyTitle = (one: AssetKind) =>
    query.trim()
      ? t('common.noResults')
      : one === 'metal'
        ? t('currency.noMetals')
        : t('currency.noRates');

  return (
    <DrawerScreen padded={false} title={t('currency.title')}>
      {(table === null && refreshing) || used === undefined ? (
        <View className="flex-1 items-center justify-center">
          <Loader />
        </View>
      ) : (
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
            <View key={one} className="flex-1">
              <CurrencyList
                rows={byKind[at] ?? []}
                frequent={frequentByKind[at] ?? []}
                baseCurrency={baseCurrency}
                direction="fromBase"
                emptyTitle={emptyTitle(one)}
                countKey={`${query}|${one}`}
                onPick={(code) => void setBaseCurrency(code)}
              />
              <View
                className={`gap-3 border-t border-border py-3 ${LAYOUT.screenX}`}
              >
                <OwnRateField kind={one} />
                <ApiKeyField slot={KEY_FOR[one]} bare />
              </View>
            </View>
          ))}
        </SlideTabs>
      )}
    </DrawerScreen>
  );
};

export default CurrencyScreen;
