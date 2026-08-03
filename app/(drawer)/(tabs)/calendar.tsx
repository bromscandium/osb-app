import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useRouter } from 'expo-router';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, Pressable, View } from 'react-native';

import { CustomFab } from '@/components/customs/CustomFab';
import { CustomTransactionRow } from '@/components/customs/CustomTransactionRow';
import { Screen } from '@/components/layout/screen';
import { DrawerButton } from '@/components/navigation/DrawerButton';
import { EmptyState } from '@/components/states/empty-state';
import { Text } from '@/components/ui/text';
import {
  addMonths,
  buildMonth,
  isoDay,
  startOfMonth,
  weekdayLabels,
} from '@/features/calendar/month';
import {
  monthTotal,
  rowsForDay,
  summariseByDay,
} from '@/features/calendar/summary';
import {
  applyFilter,
  type SearchableRow,
} from '@/features/transactions/filter';
import { transactionListQuery } from '@/features/transactions/queries';
import { formatMoney } from '@/lib/money';
import { useTheme } from '@/lib/theme';
import { useFilterStore } from '@/store/filters';
import { cn } from '@/lib/utils';

const CalendarScreen = () => {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const theme = useTheme();
  const locale = i18n.language;

  const filter = useFilterStore((state) => state.filter);
  const { data } = useLiveQuery(transactionListQuery);

  const [month, setMonth] = useState(() => startOfMonth(new Date()));
  const [selected, setSelected] = useState(() => isoDay(new Date()));

  const rows = useMemo<SearchableRow[]>(
    () =>
      applyFilter(
        (data ?? []).map((row) => ({ ...row, tagNames: [] })),
        filter,
      ),
    [data, filter],
  );

  const summaries = useMemo(() => summariseByDay(rows), [rows]);
  const weeks = useMemo(() => buildMonth(month), [month]);
  const labels = useMemo(() => weekdayLabels(locale), [locale]);
  const dayRows = useMemo(() => rowsForDay(rows, selected), [rows, selected]);

  return (
    <Screen
      edges={{ top: true, bottom: false }}
      leading={<DrawerButton label={t('common.menu')} />}
      title={t('calendar.title')}
    >
      <View className="border-b border-border px-4 pb-3">
        <View className="flex-row items-center">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="<"
            onPress={() => setMonth((current) => addMonths(current, -1))}
            className="h-10 w-10 items-center justify-center rounded-lg active:opacity-70"
          >
            <ChevronLeft color={theme.foreground} size={20} />
          </Pressable>

          <View className="flex-1 items-center">
            <Text variant="subheading">
              {new Intl.DateTimeFormat(locale, {
                month: 'long',
                year: 'numeric',
              }).format(month)}
            </Text>
            <Text variant="caption">
              {t('calendar.monthTotal')}:{' '}
              {formatMoney(monthTotal(summaries, month), 'UAH', { locale })}
            </Text>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel=">"
            onPress={() => setMonth((current) => addMonths(current, 1))}
            className="h-10 w-10 items-center justify-center rounded-lg active:opacity-70"
          >
            <ChevronRight color={theme.foreground} size={20} />
          </Pressable>
        </View>

        <View className="flex-row pt-1">
          {labels.map((weekday) => (
            <View key={weekday} className="flex-1 items-center">
              <Text variant="caption">{weekday}</Text>
            </View>
          ))}
        </View>

        {weeks.map((week) => (
          <View key={week[0]?.key} className="flex-row">
            {week.map((day) => {
              const summary = summaries.get(day.key);
              const isSelected = day.key === selected;

              return (
                <Pressable
                  key={day.key}
                  accessibilityRole="button"
                  accessibilityLabel={day.key}
                  accessibilityState={{ selected: isSelected }}
                  onPress={() => setSelected(day.key)}
                  className="flex-1 items-center py-1"
                >
                  <View
                    className={cn(
                      'h-9 w-9 items-center justify-center rounded-lg',
                      isSelected && 'bg-primary',
                      !isSelected && day.isToday && 'border border-border',
                    )}
                  >
                    <Text
                      variant="label"
                      tone={day.inCurrentMonth ? 'default' : 'muted'}
                      style={
                        isSelected ? { color: theme.background } : undefined
                      }
                    >
                      {day.dayOfMonth}
                    </Text>
                  </View>

                  <View className="h-1.5 pt-0.5">
                    {summary ? (
                      <View
                        className="h-1 w-1 rounded-full"
                        style={{
                          backgroundColor:
                            summary.total < 0 ? theme.expense : theme.income,
                        }}
                      />
                    ) : null}
                  </View>
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>

      {dayRows.length === 0 ? (
        <EmptyState
          icon="CalendarDays"
          title={t('calendar.empty')}
          hint={t('calendar.emptyHint')}
        />
      ) : (
        <FlatList
          data={dayRows}
          keyExtractor={(item) => item.id}
          contentContainerClassName="px-4 pb-28"
          renderItem={({ item }) => (
            <CustomTransactionRow
              row={item}
              locale={locale}
              onPress={() => router.push(`/transaction/${item.id}`)}
            />
          )}
        />
      )}

      <CustomFab
        icon="Plus"
        label={t('transactions.new')}
        onPress={() => router.push('/transaction/new')}
      />
    </Screen>
  );
};

export default CalendarScreen;
