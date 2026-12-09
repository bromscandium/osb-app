import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { CurrencyMark } from '@/components/icons/currency/CurrencyMark';
import { ListFooterLoader } from '@/components/feedback/ListFooterLoader';
import { ScreenFlatList } from '@/components/layout/ScreenList';
import { SelectRow } from '@/components/rows/SelectRow';
import { EmptyState } from '@/components/states/EmptyState';
import {
  shownRate,
  type RateDirection,
} from '@/features/rates/domain/direction';
import { Text } from '@/components/ui/Text';
import { LAYOUT } from '@/config/spacing';
import { useVisibleCount } from '@/hooks/useVisibleCount';
import { useTheme } from '@/lib/theme';

export interface CurrencyEntry {
  code: string;
  name: string | null;
  rate: number | undefined;
}

interface Props {
  rows: readonly CurrencyEntry[];
  frequent?: readonly CurrencyEntry[];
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
  frequent = [],
  baseCurrency,
  direction,
  emptyTitle,
  countKey,
  onPick,
}: Props) => {
  const { t } = useTranslation();
  const theme = useTheme();

  const { shown, showMore } = useVisibleCount(countKey);

  const row = (item: CurrencyEntry) => (
    <SelectRow
      key={item.code}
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
  );

  const caption = (title: string) => (
    <Text variant="caption" className={`pt-3 ${LAYOUT.screenX}`}>
      {title}
    </Text>
  );

  return (
    <ScreenFlatList
      data={rows.slice(0, shown)}
      contentContainerStyle={rows.length === 0 ? { flexGrow: 1 } : undefined}
      keyExtractor={(item) => item.code}
      onEndReachedThreshold={0.4}
      onEndReached={showMore}
      ListFooterComponent={<ListFooterLoader visible={rows.length > shown} />}
      ListHeaderComponent={
        frequent.length > 0 && rows.length > 0 ? (
          <View>
            {caption(t('currency.frequent'))}
            {frequent.map(row)}
            {caption(t('common.all'))}
          </View>
        ) : undefined
      }
      renderItem={({ item }) => row(item)}
      ListEmptyComponent={<EmptyState icon="Coins" title={emptyTitle} />}
      accessibilityLabel={t('currency.title')}
    />
  );
};
