import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { CustomMonthGrid } from '@/components/customs/CustomMonthGrid';
import { CustomTransactionRow } from '@/components/customs/CustomTransactionRow';
import { ListArea } from '@/components/layout/scroll-area';
import { Screen } from '@/components/layout/screen';
import { tabTitleKey } from '@/features/navigation/tab-config';
import { DrawerButton } from '@/components/navigation/DrawerButton';
import { EmptyState } from '@/components/states/empty-state';
import { isoDay, startOfMonth } from '@/features/calendar/month';
import {
  monthTotal,
  rowsInRange,
  summariseByDay,
} from '@/features/calendar/summary';
import {
  applyFilter,
  type SearchableRow,
} from '@/features/transactions/filter';
import { transactionSummaryQuery } from '@/features/transactions/queries';
import { useLiveData } from '@/lib/db/live';
import { formatMoney } from '@/lib/money';
import { useTheme } from '@/lib/theme';
import { useFilterStore } from '@/store/filters';
import { usePreferencesStore } from '@/store/preferences';

const CalendarScreen = () => {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const theme = useTheme();
  const locale = i18n.language;

  const filter = useFilterStore((state) => state.filter);
  const { data } = useLiveData(
    () => transactionSummaryQuery,
    ['transactions', 'accounts', 'categories', 'payees'],
  );

  const [month, setMonth] = useState(() => startOfMonth(new Date()));
  const [selected, setSelected] = useState(() => isoDay(new Date()));
  const [rangeEnd, setRangeEnd] = useState<string | null>(null);
  const baseCurrency = usePreferencesStore((state) => state.baseCurrency);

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

  const summaries = useMemo(() => summariseByDay(rows), [rows]);
  const dayRows = useMemo(
    () => rowsInRange(rows, selected, rangeEnd ?? selected),
    [rows, selected, rangeEnd],
  );

  return (
    <Screen
      edges={{ bottom: false }}
      leading={<DrawerButton label={t('common.menu')} />}
      title={t(tabTitleKey('calendar'))}
    >
      <View className="border-b border-border px-4 pb-3">
        <CustomMonthGrid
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
          contentContainerClassName="px-4 pb-28"
          renderItem={({ item }) => (
            <CustomTransactionRow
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
