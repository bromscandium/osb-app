import { useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { MonthGrid } from '@/features/calendar/components/MonthGrid';
import { MonthPicker } from '@/features/calendar/components/MonthPicker';
import { Icon } from '@/components/icons/Icon';
import { asIconName } from '@/components/icons/names';
import { Segmented } from '@/components/choice/Segmented';
import { EntityBadge } from '@/components/rows/EntityBadge';
import { Text } from '@/components/ui/Text';
import { balanceTone } from '@/features/accounts/domain/balance-tone';
import {
  calendarViews,
  summariseByCategory,
  type CalendarView,
} from '@/features/calendar/domain/by-category';
import { TransactionListRow } from '@/features/transactions/components/TransactionListRow';
import { useAccountFaces } from '@/features/transactions/hooks/useAccountFaces';
import { ScreenList, ScreenSectionList } from '@/components/layout/ScreenList';
import { Screen } from '@/components/layout/Screen';
import { ScrollArea } from '@/components/layout/ScrollArea';
import { FolderBar } from '@/components/navigation/FolderBar';
import { useFolderChrome } from '@/features/navigation/hooks/useFolderChrome';
import { EmptyState } from '@/components/states/EmptyState';
import {
  isoDay,
  monthBounds,
  periodTitle,
  startOfMonth,
} from '@/features/calendar/domain/month';
import {
  periodTotal,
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
import { LAYOUT } from '@/config/spacing';

const CalendarScreen = () => {
  const { t, i18n } = useTranslation();
  const router = useRouter();

  const openRow = useCallback(
    (id: string) => router.push(`/transaction/${id}`),
    [router],
  );
  const theme = useTheme();
  const locale = i18n.language;

  const filter = useFilterStore((state) => state.filter);
  const [month, setMonth] = useState(() => startOfMonth(new Date()));
  const [selected, setSelected] = useState(() => isoDay(new Date()));
  const [rangeEnd, setRangeEnd] = useState<string | null>(null);
  const [view, setView] = useState<CalendarView>('time');
  const [openCategory, setOpenCategory] = useState<string | null>(null);

  const bounds = useMemo(() => monthBounds(month), [month]);

  const { data } = useLiveData(
    () => transactionsBetweenQuery(bounds.from, bounds.to),
    ['transactions', 'accounts', 'categories', 'items', 'transaction_items'],
    [bounds.from, bounds.to],
  );
  const baseCurrency = useFormattingStore((state) => state.baseCurrency);
  const { accountNames, accountsById } = useAccountFaces();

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

  const shownTotal = periodTotal(summaries, selected, rangeEnd ?? selected);

  const sections = useMemo(
    () => summariseByCategory(dayRows, baseCurrency, t('categories.other')),
    [dayRows, baseCurrency, t],
  );

  useFolderChrome(null);

  const header = (
    <View>
      <View className="-mx-4 border-b border-border px-4 py-3">
        <MonthGrid
          month={month}
          locale={locale}
          selectedKey={selected}
          rangeEndKey={rangeEnd ?? undefined}
          onSelect={(day) => pickDay(day.key)}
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

      <View className="pt-3">
        <Segmented
          value={view}
          onChange={setView}
          options={calendarViews.map((value) => ({
            value,
            label: t(
              value === 'time' ? 'calendar.byTime' : 'calendar.byCategory',
            ),
          }))}
        />
      </View>
    </View>
  );

  return (
    <Screen padded={false} edges={{ top: false }}>
      <FolderBar>
        <MonthPicker
          month={month}
          locale={locale}
          subtitle={formatMoney(shownTotal, baseCurrency, { locale })}
          subtitleTone={balanceTone(shownTotal)}
          onMonthChange={setMonth}
        />
        <Text variant="caption" className="pt-1 text-center" numberOfLines={1}>
          {periodTitle(selected, rangeEnd, locale)}
        </Text>
      </FolderBar>

      {dayRows.length === 0 ? (
        <ScrollArea className="flex-1">
          <View className={`pb-8 ${LAYOUT.screenX}`}>{header}</View>
          <EmptyState
            icon="CalendarDays"
            title={t('calendar.empty')}
            hint={t('calendar.emptyHint')}
          />
        </ScrollArea>
      ) : view === 'time' ? (
        <ScreenList
          ListHeaderComponent={header}
          maintainVisibleContentPosition={{ disabled: true }}
          data={dayRows}
          keyExtractor={(item) => item.id}
          renderItem={({ item, index }) => (
            <TransactionListRow
              list="day"
              index={index}
              row={item}
              locale={locale}
              baseCurrency={baseCurrency}
              counterAccountName={accountNames.get(item.counterAccountId ?? '')}
              fromAccount={accountsById.get(item.accountId ?? '') ?? null}
              toAccount={accountsById.get(item.counterAccountId ?? '') ?? null}
              onPress={openRow}
            />
          )}
        />
      ) : (
        <ScreenSectionList
          ListHeaderComponent={header}
          maintainVisibleContentPosition={{ disabled: true }}
          sections={sections}
          keyExtractor={(item) => item.key}
          stickySectionHeadersEnabled
          renderSectionHeader={({ section }) => (
            <Text variant="caption" className="bg-background pb-2 pt-4">
              {t(`categories.kinds.${section.key}`)}
            </Text>
          )}
          renderItem={({ item }) => (
            <View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={item.name}
                accessibilityState={{ expanded: openCategory === item.key }}
                onPress={() =>
                  setOpenCategory((current) =>
                    current === item.key ? null : item.key,
                  )
                }
                className="flex-row items-center gap-3 border-b border-border py-3 active:opacity-70"
              >
                <EntityBadge
                  name={item.name}
                  icon={asIconName(item.icon)}
                  color={item.color}
                  fallback="Shapes"
                />
                <View className="flex-1">
                  <Text numberOfLines={1}>{item.name}</Text>
                  <Text variant="caption">
                    {t('tags.usage', { count: item.count })}
                  </Text>
                </View>
                <Text tone={balanceTone(item.total)}>
                  {formatMoney(item.total, baseCurrency, { locale })}
                </Text>
                <Icon
                  name={openCategory === item.key ? 'ChevronUp' : 'ChevronDown'}
                  size={16}
                  color={theme.mutedForeground}
                />
              </Pressable>

              {openCategory === item.key ? (
                <View className="pl-4">
                  {item.rows.map((row, at) => (
                    <TransactionListRow
                      list="category"
                      index={at}
                      key={row.id}
                      row={row}
                      locale={locale}
                      baseCurrency={baseCurrency}
                      counterAccountName={accountNames.get(
                        row.counterAccountId ?? '',
                      )}
                      fromAccount={
                        accountsById.get(row.accountId ?? '') ?? null
                      }
                      toAccount={
                        accountsById.get(row.counterAccountId ?? '') ?? null
                      }
                      onPress={openRow}
                    />
                  ))}
                </View>
              ) : null}
            </View>
          )}
        />
      )}
    </Screen>
  );
};

export default CalendarScreen;
