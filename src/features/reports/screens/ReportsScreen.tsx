import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useWindowDimensions, View } from 'react-native';

import { Segmented } from '@/components/choice/Segmented';
import { Loader } from '@/components/feedback/Loader';
import { Screen } from '@/components/layout/Screen';
import { Stack } from '@/components/layout/Stack';
import { DrawerButton } from '@/components/navigation/DrawerButton';
import { Section } from '@/components/rows/Section';
import { EmptyState } from '@/components/states/EmptyState';
import { Card } from '@/components/ui/Card';
import { Text } from '@/components/ui/Text';
import { SPACE } from '@/config/spacing';
import { tabTitleKey } from '@/config/tab-config';
import { balanceTone } from '@/features/accounts/domain/balance-tone';
import { AmountBar } from '@/features/reports/components/AmountBar';
import { CategoryRing } from '@/features/reports/components/CategoryRing';
import { MonthBars } from '@/features/reports/components/MonthBars';
import { WorthLine } from '@/features/reports/components/WorthLine';
import { useReportData } from '@/features/reports/hooks/useReportData';
import { CalendarField } from '@/components/fields/CalendarField';
import type { TranslationKey } from '@/lib/i18n/keys';
import { grains, type Grain } from '@/features/reports/domain/cash-flow';
import type { DatePeriod } from '@/features/transactions/domain/period';
import { formatMoney, formatUnsigned, microsFromRaw } from '@/lib/money';

const PERIODS: DatePeriod[] = ['thisMonth', 'lastMonth', 'thisYear', 'custom'];
const GRAIN_LABELS: Record<Grain, TranslationKey> = {
  day: 'reports.grainDay',
  week: 'reports.grainWeek',
  month: 'reports.grainMonth',
  year: 'reports.grainYear',
};
const CARD_PADDING = 16;

const ReportsScreen = () => {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;

  const { width } = useWindowDimensions();
  const chartWidth = width - SPACE.screenX * 2 - CARD_PADDING * 2;

  const [period, setPeriod] = useState<DatePeriod>('thisMonth');
  const [grain, setGrain] = useState<Grain>('month');
  const [custom, setCustom] = useState<{ from: string; to: string }>(() => {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth() - 2, 1);

    return { from: start.toISOString(), to: now.toISOString() };
  });

  const { loading, baseCurrency, highlights, categories, flow, worth } =
    useReportData(period, grain, custom);

  const money = (amount: number) =>
    formatMoney(microsFromRaw(amount), baseCurrency, { locale });

  const biggest = Math.abs(Number(highlights.categories[0]?.total ?? 0) || 1);

  const change = Number(highlights.change);

  return (
    <Screen
      scroll
      edges={{ bottom: false }}
      leading={<DrawerButton label={t('common.menu')} />}
      title={t(tabTitleKey('reports'))}
      headerBelow={
        <Stack gap="inline">
          <Segmented
            value={period}
            onChange={setPeriod}
            options={PERIODS.map((value) => ({
              value,
              label: t(`transactions.periods.${value}`),
            }))}
          />

          <Segmented
            value={grain}
            onChange={setGrain}
            options={grains.map((value) => ({
              value,
              label: t(GRAIN_LABELS[value]),
            }))}
          />

          {period === 'custom' ? (
            <View className="flex-row gap-2">
              <View className="flex-1">
                <CalendarField
                  label={t('transactions.minAmount')}
                  value={custom.from}
                  locale={locale}
                  todayLabel={t('common.today')}
                  closeLabel={t('common.close')}
                  onChange={(from) =>
                    setCustom((current) => ({ ...current, from }))
                  }
                />
              </View>

              <View className="flex-1">
                <CalendarField
                  label={t('transactions.maxAmount')}
                  value={custom.to}
                  locale={locale}
                  todayLabel={t('common.today')}
                  closeLabel={t('common.close')}
                  onChange={(to) =>
                    setCustom((current) => ({ ...current, to }))
                  }
                />
              </View>
            </View>
          ) : null}
        </Stack>
      }
    >
      {loading ? (
        <View className="flex-1 items-center justify-center py-10">
          <Loader />
        </View>
      ) : Number(highlights.spent) === 0 && flow.length === 0 ? (
        <EmptyState
          icon="ChartPie"
          title={t('reports.empty')}
          hint={t('reports.emptyHint')}
        />
      ) : (
        <Stack>
          <Card>
            <Text variant="label" tone="muted">
              {t('reports.spentThisPeriod')}
            </Text>
            <Text variant="title">
              {formatUnsigned(highlights.spent, baseCurrency, { locale })}
            </Text>
            <Text variant="caption">
              {highlights.ratio === null
                ? t('reports.nothingBefore')
                : t(
                    change < 0
                      ? 'reports.moreThanBefore'
                      : 'reports.lessThanBefore',
                    {
                      amount: formatUnsigned(
                        microsFromRaw(Math.abs(change)),
                        baseCurrency,
                        { locale },
                      ),
                    },
                  )}
            </Text>
          </Card>

          {highlights.categories.length > 0 ? (
            <Section title={t('reports.topCategories')}>
              {highlights.categories.map((entry) => (
                <AmountBar
                  key={entry.key}
                  name={entry.name}
                  icon={entry.icon}
                  color={entry.color}
                  amount={entry.total}
                  share={Math.abs(Number(entry.total)) / biggest}
                  currency={baseCurrency}
                  locale={locale}
                />
              ))}
            </Section>
          ) : null}

          {highlights.expenses.length > 0 ? (
            <Section title={t('reports.topExpenses')}>
              {highlights.expenses.map((entry) => (
                <AmountBar
                  key={entry.key}
                  name={entry.name}
                  icon={entry.icon}
                  color={entry.color}
                  amount={entry.total}
                  share={
                    Math.abs(Number(entry.total)) /
                    Math.abs(Number(highlights.expenses[0]?.total ?? 1) || 1)
                  }
                  currency={baseCurrency}
                  locale={locale}
                />
              ))}
            </Section>
          ) : null}

          {categories.length > 0 ? (
            <Section title={t('reports.spendingByCategory')}>
              <View className="items-center py-2">
                <CategoryRing
                  data={(
                    categories.find((section) => section.key === 'expense')
                      ?.data ?? []
                  )
                    .slice(0, 8)
                    .map((entry) => ({
                      name: entry.name,
                      color: entry.color,
                      total: Number(entry.total),
                    }))}
                />
              </View>

              {categories
                .find((section) => section.key === 'expense')
                ?.data.map((entry) => (
                  <AmountBar
                    key={entry.key}
                    name={entry.name}
                    icon={entry.icon}
                    color={entry.color}
                    amount={entry.total}
                    share={Math.abs(Number(entry.total)) / biggest}
                    currency={baseCurrency}
                    locale={locale}
                  />
                ))}
            </Section>
          ) : null}

          {flow.length > 0 ? (
            <Section title={t('reports.cashFlow')}>
              <MonthBars
                width={chartWidth}
                labels={flow.map((month) => month.month.slice(5))}
                earned={flow.map((month) => Number(month.earned))}
                spent={flow.map((month) => Number(month.spent))}
              />

              {flow.map((month) => (
                <View
                  key={month.month}
                  className="flex-row items-center gap-3 border-b border-border py-2"
                >
                  <Text className="flex-1">{month.month}</Text>
                  <Text variant="caption" tone="income">
                    {money(Number(month.earned))}
                  </Text>
                  <Text variant="caption" tone="expense">
                    {money(Number(month.spent))}
                  </Text>
                  <Text tone={balanceTone(month.net)}>
                    {money(Number(month.net))}
                  </Text>
                </View>
              ))}
            </Section>
          ) : null}

          {worth.length > 0 ? (
            <Section title={t('reports.netWorthOverTime')}>
              <WorthLine
                width={chartWidth}
                values={worth.map((point) => Number(point.total))}
              />

              {worth.map((point) => (
                <View
                  key={point.month}
                  className="flex-row items-center justify-between border-b border-border py-2"
                >
                  <Text>{point.month}</Text>
                  <Text tone={balanceTone(point.total)}>
                    {money(Number(point.total))}
                  </Text>
                </View>
              ))}
            </Section>
          ) : null}
        </Stack>
      )}
    </Screen>
  );
};

export default ReportsScreen;
