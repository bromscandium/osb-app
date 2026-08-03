import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { SectionList, View } from 'react-native';

import { CustomFab } from '@/components/customs/CustomFab';
import { CustomTransactionRow } from '@/components/customs/CustomTransactionRow';
import { Screen } from '@/components/layout/screen';
import { EmptyState } from '@/components/states/empty-state';
import { Text } from '@/components/ui/text';
import { groupByDay } from '@/features/transactions/grouping';
import { transactionListQuery } from '@/features/transactions/queries';
import { formatMoney } from '@/lib/money';

const TransactionsScreen = () => {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const { data } = useLiveQuery(transactionListQuery);

  const sections = useMemo(() => groupByDay(data ?? []), [data]);
  const locale = i18n.language;

  const formatDay = (day: string) =>
    new Intl.DateTimeFormat(locale, {
      weekday: 'short',
      day: 'numeric',
      month: 'long',
    }).format(new Date(`${day}T00:00:00`));

  return (
    <Screen
      edges={{ top: true, bottom: false }}
      title={t('transactions.title')}
    >
      {sections.length === 0 ? (
        <EmptyState
          icon="Receipt"
          title={t('transactions.empty')}
          hint={t('transactions.emptyHint')}
        />
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={(item) => item.id}
          contentContainerClassName="px-4 pb-28"
          stickySectionHeadersEnabled={false}
          renderSectionHeader={({ section }) => (
            <View className="flex-row items-center justify-between bg-background pb-1 pt-4">
              <Text variant="label" tone="muted">
                {formatDay(section.date)}
              </Text>
              <Text variant="caption">
                {formatMoney(section.total, 'UAH', { locale })}
              </Text>
            </View>
          )}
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

export default TransactionsScreen;
