import { useTranslation } from 'react-i18next';

import { CurrencyMark } from '@/components/icons/currency/CurrencyMark';
import { ListFooterLoader } from '@/components/feedback/ListFooterLoader';
import { ScreenList } from '@/components/layout/ScreenList';
import { SelectRow } from '@/components/rows/SelectRow';
import { EmptyState } from '@/components/states/EmptyState';
import {
  shownRate,
  type RateDirection,
} from '@/features/rates/domain/direction';
import { useVisibleCount } from '@/hooks/useVisibleCount';
import { useTheme } from '@/lib/theme';

export interface CurrencyEntry {
  code: string;
  name: string | null;
  rate: number | undefined;
}

interface Props {
  rows: readonly CurrencyEntry[];
  baseCurrency: string;
  direction: RateDirection;
  emptyTitle: string;
  countKey: string;
  onPick: (code: string) => void;
}

const readable = (rate: number): string =>
  rate < 0.01 ? rate.toPrecision(4) : rate.toFixed(4);

export const CurrencyList = ({
  rows,
  baseCurrency,
  direction,
  emptyTitle,
  countKey,
  onPick,
}: Props) => {
  const { t } = useTranslation();
  const theme = useTheme();

  const { shown, showMore } = useVisibleCount(countKey);

  return (
    <ScreenList
      data={rows.slice(0, shown)}
      contentContainerStyle={rows.length === 0 ? { flexGrow: 1 } : undefined}
      keyExtractor={(item) => item.code}
      initialNumToRender={12}
      maxToRenderPerBatch={12}
      windowSize={7}
      removeClippedSubviews
      onEndReachedThreshold={0.4}
      onEndReached={showMore}
      ListFooterComponent={<ListFooterLoader visible={rows.length > shown} />}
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
          onPress={() => onPick(item.code)}
        />
      )}
      ListEmptyComponent={<EmptyState icon="Coins" title={emptyTitle} />}
      accessibilityLabel={t('currency.title')}
    />
  );
};
