import { useMemo, useState } from 'react';
import { HelpButton } from '@/features/help/components/HelpButton';
import { useTranslation } from 'react-i18next';
import { useWindowDimensions, View } from 'react-native';

import { SideRail } from '@/components/choice/SideRail';
import { asIconName } from '@/components/icons/names';
import { TabPager } from '@/components/choice/TabPager';
import { ScrollArea } from '@/components/layout/ScrollArea';
import { Loader } from '@/components/feedback/Loader';
import { Screen } from '@/components/layout/Screen';
import { useFolderChrome } from '@/features/navigation/hooks/useFolderChrome';
import { LAYOUT, SPACE } from '@/config/spacing';
import { CategoriesPanel } from '@/features/reports/components/CategoriesPanel';
import type { CategoryKind } from '@/features/reports/components/CategoriesPanel';
import { FlowPanel } from '@/features/reports/components/FlowPanel';
import { OverviewPanel } from '@/features/reports/components/OverviewPanel';
import { PeriodBar } from '@/features/reports/components/PeriodBar';
import { ReportSettingsSheet } from '@/features/reports/components/ReportSettingsSheet';
import { WorthPanel } from '@/features/reports/components/WorthPanel';
import {
  reportTabList,
  reportTabs,
  showsGrain,
} from '@/features/reports/domain/tabs';
import type { ReportTab } from '@/features/reports/domain/tabs';
import type { Grain } from '@/features/reports/domain/cash-flow';
import {
  bucketRange,
  grainOf,
  labelOf,
  newCursor,
  rangeOf,
  stepBy,
  type PeriodCursor,
  type Span,
} from '@/features/reports/domain/report-period';
import { useDrillDown } from '@/features/reports/hooks/useDrillDown';
import { useReportData } from '@/features/reports/hooks/useReportData';
import { useLedgerOptions } from '@/hooks/useLedgerOptions';

const CARD_PADDING = 16;

const ReportsScreen = () => {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;

  const { width } = useWindowDimensions();
  const chartWidth = width - SPACE.screenX * 2 - CARD_PADDING * 2;

  const [tab, setTab] = useState<ReportTab>('overview');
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

  const { loading, baseCurrency, highlights, categories, flow, worth } =
    useReportData(range, grain, accountId);

  const accountIds = accountId ? [accountId] : undefined;

  useFolderChrome(<HelpButton section="reports" />);

  return (
    <Screen padded={false} edges={{ top: false, bottom: false }}>
      <View className={`pb-3 ${LAYOUT.screenX}`}>
        <PeriodBar
          label={labelOf(cursor, locale)}
          previousLabel={t('reports.previousPeriod')}
          nextLabel={t('reports.nextPeriod')}
          onStep={(delta) => setCursor((current) => stepBy(current, delta))}
          onPress={() => setSettingsOpen(true)}
        />
      </View>

      {loading ? (
        <View className="flex-1 items-center justify-center py-10">
          <Loader />
        </View>
      ) : (
        <View className="flex-1 flex-row">
          <SideRail
            options={reportTabList.map((entry) => ({
              value: entry.key,
              label: t(entry.titleKey),
              icon: asIconName(entry.icon) ?? undefined,
            }))}
            value={tab}
            onChange={setTab}
          />

          <TabPager
            index={reportTabs.indexOf(tab)}
            onIndexChange={(at) => setTab(reportTabs[at] ?? 'overview')}
          >
            <ScrollArea contentContainerClassName={LAYOUT.screen}>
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
                onExpense={() =>
                  drillDown({ range, accountIds, types: ['expense'] })
                }
                onSeeAll={() => setTab('categories')}
              />
            </ScrollArea>

            <ScrollArea contentContainerClassName={LAYOUT.screen}>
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
            </ScrollArea>

            <ScrollArea contentContainerClassName={LAYOUT.screen}>
              <FlowPanel
                flow={flow}
                width={chartWidth}
                baseCurrency={baseCurrency}
                locale={locale}
                onBucket={(bucket) =>
                  drillDown({ range: bucketRange(bucket, grain), accountIds })
                }
              />
            </ScrollArea>

            <ScrollArea contentContainerClassName={LAYOUT.screen}>
              <WorthPanel
                worth={worth}
                width={chartWidth}
                baseCurrency={baseCurrency}
                locale={locale}
                onBucket={(bucket) =>
                  drillDown({ range: bucketRange(bucket, grain), accountIds })
                }
              />
            </ScrollArea>
          </TabPager>
        </View>
      )}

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
