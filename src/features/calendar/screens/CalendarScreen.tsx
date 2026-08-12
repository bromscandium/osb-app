import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { MonthGrid } from '@/features/calendar/components/MonthGrid';
import { TransactionListRow } from '@/features/transactions/components/TransactionListRow';
import { ListArea } from '@/components/layout/ScrollArea';
import { Screen } from '@/components/layout/Screen';
import { tabTitleKey } from '@/config/tab-config';
import { DrawerButton } from '@/components/navigation/DrawerButton';
import { EmptyState } from '@/components/states/EmptyState';
import {
  isoDay,
  monthBounds,
  startOfMonth,
} from '@/features/calendar/domain/month';
import {
  monthTotal,
  rowsInRange,
  summariseByDay,
} from '@/features/calendar/domain/summary';
import {
  applyFilter,
  type SearchableRow,
} from '@/features/transactions/domain/filter';
import { transactionsBetweenQuery } from '@/lib/db/repositories/transactions';
import { useLiveData } from '@/hooks/useLiveData';
import { formatMoney } from '@/lib/money';
import { useTheme } from '@/lib/theme';
import { useFilterStore } from '@/store/filters';
import { useFormattingStore } from '@/store/formatting';
import { LAYOUT, SPACE } from '@/config/spacing';
import { useListBottomSpace } from '@/hooks/useListBottomSpace';

const CalendarScreen = () => {
  const { t, i18n } = useTranslation();
  const bottomSpace = useListBottomSpace();
  const router = useRouter();
  const theme = useTheme();
  const locale = i18n.language;

  const filter = useFilterStore((state) => state.filter);
  const [month, setMonth] = useState(() => startOfMonth(new Date()));
  const [selected, setSelected] = useState(() => isoDay(new Date()));
  const [rangeEnd, setRangeEnd] = useState<string | null>(null);

  const bounds = useMemo(() => monthBounds(month), [month]);

  const { data } = useLiveData(
    () => transactionsBetweenQuery(bounds.from, bounds.to),
    ['transactions', 'accounts', 'categories', 'payees'],
    [bounds.from, bounds.to],
  );
  const baseCurrency = useFormattingStore((state) => state.baseCurrency);

  const pickDay = (key: string) => {
    if (rangeEnd !== null || key <= selected) {
      setSelected(key);
      setRangeEnd(null);
      return;
    }

    setRangeEnd(key);
  };

  const rows = useMemo<SearchableRow[]>(
    () =>
      applyFilter(
        (data ?? []).map((row) => ({ ...row, tagNames: [] })),
        filter,
      ),
    [data, filter],
  );

  const summaries = useMemo(
    () => summariseByDay(rows, baseCurrency),
    [rows, baseCurrency],
  );
  const dayRows = useMemo(
    () => rowsInRange(rows, selected, rangeEnd ?? selected),
    [rows, selected, rangeEnd],
  );

  return (
    <Screen
      padded={false}
      edges={{ bottom: false }}
      leading={<DrawerButton label={t('common.menu')} />}
      title={t(tabTitleKey('calendar'))}
    >
      <View className={`border-b border-border pb-3 ${LAYOUT.screenX}`}>
        <MonthGrid
          month={month}
          locale={locale}
          selectedKey={selected}
          rangeEndKey={rangeEnd ?? undefined}
          onMonthChange={setMonth}
          onSelect={(day) => pickDay(day.key)}
          subtitle={`${t('calendar.monthTotal')}: ${formatMoney(
            monthTotal(summaries, month),
            baseCurrency,
            { locale },
          )}`}
          markFor={(key) => {
            const summary = summaries.get(key);
            if (!summary) return [];

            const colours: Record<string, string> = {
              expense: theme.expense,
              income: theme.income,
              transfer: theme.transfer,
            };

            return [...summary.kinds]
              .map((kind) => colours[kind])
              .filter((colour): colour is string => Boolean(colour));
          }}
        />
      </View>

      {dayRows.length === 0 ? (
        <EmptyState
          icon="CalendarDays"
          title={t('calendar.empty')}
          hint={t('calendar.emptyHint')}
        />
      ) : (
        <ListArea
          data={dayRows}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{
            paddingHorizontal: SPACE.screenX,
            paddingBottom: bottomSpace,
          }}
          scrollIndicatorInsets={{ bottom: bottomSpace }}
          renderItem={({ item }) => (
            <TransactionListRow
              row={item}
              locale={locale}
              baseCurrency={baseCurrency}
              onPress={() => router.push(`/transaction/${item.id}`)}
            />
          )}
        />
      )}
    </Screen>
  );
};

export default CalendarScreen;
