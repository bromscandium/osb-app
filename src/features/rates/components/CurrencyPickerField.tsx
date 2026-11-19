import ChevronDown from 'lucide-react-native/icons/chevron-down';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useWindowDimensions, View } from 'react-native';

import { Press } from '@/components/ui/Press';
import { OptionList, type Option } from '@/components/choice/OptionList';
import { SearchInput } from '@/components/choice/SearchInput';
import { Segmented } from '@/components/choice/Segmented';
import { FieldLabel } from '@/components/fields/FieldLabel';
import { Overlay } from '@/components/overlays/Overlay';
import { OverlayTitle } from '@/components/overlays/OverlayTitle';
import { SheetScrollView } from '@/components/overlays/SheetScroll';
import { Text } from '@/components/ui/Text';
import { useSquare } from '@/hooks/useSquare';
import { useLiveData } from '@/hooks/useLiveData';
import { currencyUseQuery } from '@/lib/db/repositories/transactions';
import { useTheme } from '@/lib/theme';
import { useRatesStore } from '@/store/rates';
import {
  assetKinds,
  kindOf,
  METALS,
  TRACKED_CRYPTO,
  type AssetKind,
} from '../domain/assets';
import {
  CURRENCY_PAGE,
  frequentCodes,
  nearEnd,
} from '../domain/currency-picks';

interface Props {
  label: string;
  quiet?: boolean;
  options: readonly Option<string>[];
  value: string | null;
  onChange: (value: string) => void;
  error?: string;
}

const useOffered = (options: readonly Option<string>[]) => {
  const table = useRatesStore((state) => state.table);

  return useMemo(() => {
    const rates = table?.rates ?? {};
    const known = new Set(options.map((option) => option.value));
    const extra = [
      ...TRACKED_CRYPTO.map((asset) => asset.code),
      ...METALS.map((metal) => metal.code).filter((code) => code in rates),
    ].filter((code) => !known.has(code));

    return [
      ...options,
      ...extra.map((code) => ({ value: code, label: code, mark: code })),
    ];
  }, [options, table]);
};

const usePicks = (
  offered: readonly Option<string>[],
  kind: AssetKind,
  query: string,
) => {
  const { t } = useTranslation();
  const { data: used } = useLiveData(
    () => currencyUseQuery(),
    ['transactions'],
  );

  return useMemo(() => {
    const needle = query.trim().toLowerCase();
    const mine = offered.filter((option) => kindOf(option.value) === kind);
    const matching = needle
      ? mine.filter((option) =>
          `${option.value} ${option.hint ?? ''}`.toLowerCase().includes(needle),
        )
      : mine;
    const codes = new Set(mine.map((option) => option.value));
    const frequent = needle
      ? []
      : frequentCodes(
          (used ?? []).map((row) => row.currency),
          codes,
          kind,
        ).flatMap((code) => mine.filter((option) => option.value === code));

    return { frequent, matching, title: t('currency.frequent') };
  }, [offered, kind, query, used, t]);
};

const LIST_SHARE = 0.55;

interface ChoicesProps {
  kind: AssetKind;
  query: string;
  value: string | null;
  title: string;
  frequent: Option<string>[];
  matching: Option<string>[];
  shown: number;
  onMore: () => void;
  onPick: (code: string) => void;
}

const Choices = ({
  kind,
  query,
  value,
  title,
  frequent,
  matching,
  shown,
  onMore,
  onPick,
}: ChoicesProps) => {
  const { t } = useTranslation();
  const window = useWindowDimensions();

  return (
    <SheetScrollView
      style={{ flexShrink: 1, maxHeight: window.height * LIST_SHARE }}
      showsVerticalScrollIndicator={false}
      scrollEventThrottle={64}
      onScroll={({ nativeEvent }) => {
        if (
          nearEnd(
            nativeEvent.contentOffset.y,
            nativeEvent.layoutMeasurement.height,
            nativeEvent.contentSize.height,
          )
        )
          onMore();
      }}
    >
      {matching.length === 0 ? (
        <Text tone="muted" className="py-6 text-center">
          {kind === 'metal' && !query.trim()
            ? t('currency.noMetals')
            : t('common.noResults')}
        </Text>
      ) : (
        <OptionList
          options={matching}
          sections={[
            ...(frequent.length > 0
              ? [{ key: 'frequent', title, data: frequent }]
              : []),
            {
              key: 'all',
              title: t('common.all'),
              data: matching.slice(0, shown),
            },
          ]}
          selected={value ?? ''}
          onSelect={onPick}
        />
      )}
    </SheetScrollView>
  );
};

export const CurrencyPickerField = ({
  label,
  quiet = false,
  options,
  value,
  onChange,
  error,
}: Props) => {
  const { t } = useTranslation();
  const square = useSquare();
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState<AssetKind>('fiat');
  const [shown, setShown] = useState(CURRENCY_PAGE);

  const offered = useOffered(options);
  const { frequent, matching, title } = usePicks(offered, kind, query);
  const selected = offered.find((option) => option.value === value);

  const pick = (next: string) => {
    onChange(next);
    setOpen(false);
  };

  return (
    <View className="gap-1">
      <FieldLabel label={label} quiet={quiet} />

      <Press
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={() => {
          setQuery('');
          setShown(CURRENCY_PAGE);
          setKind(value ? kindOf(value) : 'fiat');
          setOpen(true);
        }}
        style={{ height: square(52).height }}
        className="flex-row items-center rounded-lg border border-input bg-background px-3 active:opacity-70"
      >
        <Text className="flex-1" tone={selected ? 'default' : 'muted'}>
          {selected?.label ?? label}
        </Text>
        <ChevronDown color={theme.mutedForeground} size={18} />
      </Press>

      {error ? (
        <Text variant="caption" tone="destructive">
          {error}
        </Text>
      ) : null}

      <Overlay visible={open} onClose={() => setOpen(false)}>
        <OverlayTitle>{label}</OverlayTitle>

        <View className="pb-3">
          <Segmented
            value={kind}
            onChange={(next) => {
              setKind(next);
              setShown(CURRENCY_PAGE);
            }}
            options={assetKinds.map((one) => ({
              value: one,
              label: t(`currency.kinds.${one}`),
            }))}
          />
        </View>

        <Choices
          kind={kind}
          query={query}
          value={value}
          title={title}
          frequent={frequent}
          matching={matching}
          shown={shown}
          onMore={() =>
            setShown((was) =>
              was < matching.length ? was + CURRENCY_PAGE : was,
            )
          }
          onPick={pick}
        />

        <View className="pt-4">
          <SearchInput
            value={query}
            onChange={(next) => {
              setQuery(next);
              setShown(CURRENCY_PAGE);
            }}
            placeholder={t('common.search')}
          />
        </View>
      </Overlay>
    </View>
  );
};
