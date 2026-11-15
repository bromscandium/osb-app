import { useMemo, useState } from 'react';
import { useBottomSpace } from '@/components/navigation/BottomSpace';
import { useTranslation } from 'react-i18next';
import { useWindowDimensions, View } from 'react-native';

import { RAIL_WIDTH, SideRail } from '@/components/choice/SideRail';
import { asIconName } from '@/components/icons/names';
import { TabPager } from '@/components/choice/TabPager';
import { ScrollArea } from '@/components/layout/ScrollArea';
import { Loader } from '@/components/feedback/Loader';
import { Screen } from '@/components/layout/Screen';
import { FolderBar } from '@/components/navigation/FolderBar';
import { useFolderChrome } from '@/features/navigation/hooks/useFolderChrome';
import { LAYOUT, SPACE } from '@/config/spacing';
import { CategoriesPanel } from '@/features/reports/components/CategoriesPanel';
import type { CategoryKind } from '@/features/reports/components/CategoriesPanel';
import { FlowPanel } from '@/features/reports/components/FlowPanel';
import { BudgetsPanel } from '@/features/reports/components/BudgetsPanel';
import { TotalsPanel } from '@/features/reports/components/TotalsPanel';
import { OverviewPanel } from '@/features/reports/components/OverviewPanel';
import { PeriodBar } from '@/features/reports/components/PeriodBar';
import { ReportSettingsSheet } from '@/features/reports/components/ReportSettingsSheet';
import { WorthPanel } from '@/features/reports/components/WorthPanel';
import {
  reportTabList,
  showsGrain,
  shownTabs,
} from '@/features/reports/domain/tabs';
import { FeesPanel } from '@/features/reports/components/FeesPanel';
import type { ReportTab } from '@/features/reports/domain/tabs';
import type { Grain } from '@/features/reports/domain/cash-flow';
import {
  atLatest,
  bucketRange,
  grainOf,
  labelOf,
  newCursor,
  rangeOf,
  spanDays,
  stepBy,
  type PeriodCursor,
  type Span,
} from '@/features/reports/domain/report-period';
import { useDrillDown } from '@/features/reports/hooks/useDrillDown';
import { useReportData } from '@/features/reports/hooks/useReportData';
import { useLedgerOptions } from '@/hooks/useLedgerOptions';
import { useNavigationStore } from '@/store/navigation';

const CARD_PADDING = 16;
const RAIL_BORDER = 1;

const ReportsScreen = () => {
  const bottomSpace = useBottomSpace() ?? 0;
  const { t, i18n } = useTranslation();
  const locale = i18n.language;

  const { width } = useWindowDimensions();
  const chartWidth =
    width - RAIL_WIDTH - RAIL_BORDER - SPACE.screenX * 2 - CARD_PADDING * 2;

  const reportOrder = useNavigationStore((state) => state.reportOrder);
  const hiddenReports = useNavigationStore((state) => state.hiddenReports);
  const shown = useMemo(
    () => shownTabs(reportOrder, hiddenReports),
    [reportOrder, hiddenReports],
  );

  const [chosenTab, setTab] = useState<ReportTab>('overview');
  const tab = shown.includes(chosenTab) ? chosenTab : (shown[0] ?? 'overview');
  const [cursor, setCursor] = useState<PeriodCursor>(() => newCursor('month'));
  const [accountId, setAccountId] = useState<string | null>(null);
  const [kind, setKind] = useState<CategoryKind>('expense');
  const [chosenGrain, setChosenGrain] = useState<Grain | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const range = useMemo(() => rangeOf(cursor), [cursor]);
  const grain = chosenGrain ?? grainOf(cursor);

  const { accountOptions, accountSections } = useLedgerOptions({
    kind: 'expense',
  });
  const drillDown = useDrillDown();

  const {
    loading,
    baseCurrency,
    highlights,
    categories,
    items,
    purchases,
    tagged,
    budgetLines,
    flow,
    moved,
    worth,
    fees,
  } = useReportData(range, grain, accountId);

  const accountIds = accountId ? [accountId] : undefined;

  useFolderChrome(null);

  const panels: Record<ReportTab, React.ReactNode> = {
    overview: (
      <OverviewPanel
        highlights={highlights}
        baseCurrency={baseCurrency}
        locale={locale}
        onCategory={(entry) =>
          drillDown({
            range,
            accountIds,
            categoryIds: [entry.key],
            types: ['expense'],
          })
        }
        onExpense={() => drillDown({ range, accountIds, types: ['expense'] })}
      />
    ),
    categories: (
      <CategoriesPanel
        sections={categories}
        kind={kind}
        onKindChange={setKind}
        baseCurrency={baseCurrency}
        locale={locale}
        onCategory={(categoryId, chosen) =>
          drillDown({
            range,
            accountIds,
            categoryIds: [categoryId],
            types: [chosen],
          })
        }
      />
    ),
    items: (
      <TotalsPanel
        entries={items}
        title="reports.spendingByItem"
        counter="reports.timesBought"
        icon="ShoppingBag"
        baseCurrency={baseCurrency}
        locale={locale}
        onEntry={(name) => drillDown({ range, accountIds, query: name })}
      />
    ),
    purchases: (
      <TotalsPanel
        entries={purchases}
        title="reports.spendingByList"
        counter="tags.usage"
        icon="Receipt"
        baseCurrency={baseCurrency}
        locale={locale}
        onEntry={(name) => drillDown({ range, accountIds, query: name })}
      />
    ),
    tags: (
      <TotalsPanel
        entries={tagged}
        title="settings.tags"
        counter="tags.usage"
        icon="Tags"
        baseCurrency={baseCurrency}
        locale={locale}
        onEntry={(name) => drillDown({ range, accountIds, query: name })}
      />
    ),
    budgets: (
      <BudgetsPanel
        lines={budgetLines}
        days={spanDays(range)}
        baseCurrency={baseCurrency}
        locale={locale}
        onLine={() => drillDown({ range, accountIds, types: ['expense'] })}
      />
    ),
    flow: (
      <FlowPanel
        flow={flow}
        moved={moved}
        width={chartWidth}
        baseCurrency={baseCurrency}
        locale={locale}
        onBucket={(bucket) =>
          drillDown({ range: bucketRange(bucket, grain), accountIds })
        }
      />
    ),
    fees: (
      <FeesPanel
        report={fees}
        baseCurrency={baseCurrency}
        locale={locale}
        onAccount={(id) => drillDown({ range, accountIds: [id] })}
      />
    ),
    worth: (
      <WorthPanel
        worth={worth}
        width={chartWidth}
        baseCurrency={baseCurrency}
        locale={locale}
        onBucket={(bucket) =>
          drillDown({ range: bucketRange(bucket, grain), accountIds })
        }
      />
    ),
  };

  return (
    <Screen padded={false} edges={{ top: false, bottom: false }}>
      <FolderBar>
        <PeriodBar
          label={labelOf(cursor, locale)}
          previousLabel={t('reports.previousPeriod')}
          nextLabel={t('reports.nextPeriod')}
          latest={atLatest(cursor)}
          onStep={(delta) =>
            setCursor((current) =>
              delta > 0 && atLatest(current) ? current : stepBy(current, delta),
            )
          }
          onPress={() => setSettingsOpen(true)}
        />
      </FolderBar>

      <View className="flex-1 flex-row">
        <SideRail
          options={shown.map((key) => {
            const entry = reportTabList.find((one) => one.key === key);

            return {
              value: key,
              label: t(entry?.titleKey ?? 'reports.title'),
              icon: asIconName(entry?.icon ?? null) ?? undefined,
            };
          })}
          value={tab}
          onChange={setTab}
          bottomInset={bottomSpace}
        />

        {loading ? (
          <View className="flex-1 items-center justify-center py-10">
            <Loader />
          </View>
        ) : (
          <TabPager index={Math.max(0, shown.indexOf(tab))}>
            {shown.map((key) => (
              <ScrollArea
                key={key}
                contentContainerClassName={LAYOUT.screen}
                contentContainerStyle={{ paddingBottom: bottomSpace }}
              >
                {panels[key]}
              </ScrollArea>
            ))}
          </TabPager>
        )}
      </View>

      <ReportSettingsSheet
        visible={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        span={cursor.span}
        onSpanChange={(span: Span) =>
          setCursor((current) => ({ ...current, span }))
        }
        custom={cursor.custom}
        onCustomChange={(custom) =>
          setCursor((current) => ({ ...current, custom }))
        }
        accountOptions={accountOptions}
        accountSections={accountSections}
        accountId={accountId}
        onAccountChange={setAccountId}
        grain={grain}
        onGrainChange={setChosenGrain}
        showGrain={showsGrain(tab)}
        locale={locale}
      />
    </Screen>
  );
};

export default ReportsScreen;
