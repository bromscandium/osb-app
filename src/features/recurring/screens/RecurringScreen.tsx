import { useLiveQuery } from '@/lib/db/live';
import { useBottomSpace } from '@/components/navigation/BottomSpace';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Press } from '@/components/ui/Press';
import { SearchBar } from '@/components/choice/SearchBar';
import { ScreenList } from '@/components/layout/ScreenList';
import { Screen } from '@/components/layout/Screen';
import { FolderBar } from '@/components/navigation/FolderBar';
import { useFolderChrome } from '@/features/navigation/hooks/useFolderChrome';
import { EmptyState } from '@/components/states/EmptyState';
import { Text } from '@/components/ui/Text';
import {
  RecurrenceEditor,
  type RecurrenceDraft,
} from '@/features/recurring/components/RecurrenceEditor';
import {
  createRecurrence,
  defaultStart,
  deleteRecurrence,
  recurrenceListQuery,
  updateRecurrence,
  type RecurrenceTemplate,
} from '@/lib/db/repositories/recurrences';
import { formatMoney, fromMicros, microsFromRaw } from '@/lib/money';
import { accountListQuery } from '@/lib/db/repositories/accounts';
import { categoryListQuery } from '@/lib/db/repositories/categories';
import { PairBadge } from '@/components/rows/PairBadge';
import { RecurringFilterSheet } from '../components/RecurringFilterSheet';
import {
  emptyRecurringFilter,
  matchesRecurring,
  recurringFilterCount,
} from '../domain/filter';
import { rateBetween } from '@/features/rates/domain/api';
import { useFormattingStore } from '@/store/formatting';
import { useRatesStore } from '@/store/rates';
import { LAYOUT } from '@/config/spacing';
import { useClosable } from '@/hooks/useClosable';

const emptyDraft = (): RecurrenceDraft => ({
  id: null,
  type: 'expense',
  amount: '',
  currency: '',
  accountId: null,
  categoryId: null,
  note: '',
  frequency: 'monthly',
  interval: '1',
  autoPost: true,
  startsOn: defaultStart(),
  remindOn: true,
  remindDays: '1',
  remindHour: 12,
  remindMinute: 0,
});

const RecurringScreen = () => {
  const bottomSpace = useBottomSpace() ?? 0;
  const { t, i18n } = useTranslation();

  const { data } = useLiveQuery(recurrenceListQuery());
  const { data: accountRows } = useLiveQuery(accountListQuery());
  const { data: categoryRows } = useLiveQuery(categoryListQuery());

  const pieceOf = (
    list:
      | readonly {
          id: string;
          name: string;
          color: string | null;
          icon: string | null;
        }[]
      | undefined,
    id: string | null,
  ) => {
    const found = (list ?? []).find((one) => one.id === id);

    return {
      name: found?.name ?? '',
      icon: found?.icon ?? null,
      color: found?.color ?? null,
    };
  };
  const [query, setQuery] = useState('');

  const [filter, setFilter] = useState(emptyRecurringFilter);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const baseCurrency = useFormattingStore((state) => state.baseCurrency);
  const table = useRatesStore((state) => state.table);

  const needle = query.trim().toLowerCase();
  const rows = (data ?? []).filter((row) => {
    const template = row.template as RecurrenceTemplate;
    const named = `${template.note ?? ''} ${row.frequency}`
      .toLowerCase()
      .includes(needle);

    return (
      named &&
      matchesRecurring(
        {
          frequency: row.frequency,
          type: template.type,
          accountId: template.accountId,
          categoryId: template.categoryId,
          baseAmount:
            fromMicros(microsFromRaw(template.amount)) *
            rateBetween(template.currency, baseCurrency, table),
        },
        filter,
      )
    );
  });

  const editor = useClosable<RecurrenceDraft>();
  const draft = editor.shown;

  useFolderChrome(null);

  return (
    <Screen padded={false} edges={{ top: false, bottom: false }}>
      <FolderBar>
        <SearchBar
          inline
          value={query}
          placeholder={t('common.search')}
          clearLabel={t('common.close')}
          createLabel={t('recurring.new')}
          filterCount={recurringFilterCount(filter)}
          filterLabel={t('transactions.filters')}
          onOpenFilters={() => setFiltersOpen(true)}
          onChange={setQuery}
          onCreate={() => editor.open(emptyDraft())}
        />
      </FolderBar>

      {rows.length === 0 ? (
        <EmptyState
          icon="Repeat"
          title={t('recurring.empty')}
          hint={t('recurring.emptyHint')}
        />
      ) : (
        <ScreenList
          data={rows}
          contentContainerStyle={{ paddingBottom: bottomSpace }}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => {
            const template = item.template as RecurrenceTemplate;
            const category = pieceOf(categoryRows, template.categoryId);
            const account = pieceOf(accountRows, template.accountId);

            return (
              <Press
                accessibilityRole="button"
                accessibilityLabel={template.note ?? item.frequency}
                onPress={() =>
                  editor.open({
                    id: item.id,
                    type: template.type,
                    amount: String(
                      Math.abs(fromMicros(microsFromRaw(template.amount))),
                    ),
                    currency: template.currency,
                    accountId: template.accountId,
                    categoryId: template.categoryId,
                    note: template.note ?? '',
                    frequency: item.frequency,
                    interval: String(item.interval),
                    autoPost: Boolean(item.autoPost),
                    startsOn: item.startsOn,
                    remindOn: item.remindOn,
                    remindDays: String(item.remindDays),
                    remindHour: item.remindHour,
                    remindMinute: item.remindMinute,
                  })
                }
                className="py-3 active:opacity-70"
              >
                <View className={`flex-row items-center ${LAYOUT.inlineGap}`}>
                  <PairBadge from={category} to={account} fallback="Repeat" />

                  <View className="flex-1">
                    <Text>{template.note ?? t('recurring.untitled')}</Text>
                    <Text variant="caption" numberOfLines={1}>
                      {item.nextRunAt
                        ? t('recurring.next', {
                            date: new Intl.DateTimeFormat(i18n.language, {
                              dateStyle: 'medium',
                            }).format(new Date(item.nextRunAt)),
                          })
                        : t('recurring.finished')}
                    </Text>
                  </View>

                  <Text
                    tone={template.type === 'income' ? 'income' : 'expense'}
                  >
                    {formatMoney(
                      microsFromRaw(Math.abs(Number(template.amount))),
                      template.currency,
                      { locale: i18n.language },
                    )}
                  </Text>
                </View>
              </Press>
            );
          }}
        />
      )}

      <RecurringFilterSheet
        visible={filtersOpen}
        filter={filter}
        onChange={setFilter}
        onClose={() => setFiltersOpen(false)}
      />

      {draft ? (
        <RecurrenceEditor
          visible={editor.visible}
          draft={draft}
          onClose={() => editor.close()}
          onSubmit={async (values) => {
            if (draft.id) await updateRecurrence(draft.id, values);
            else await createRecurrence(values);
          }}
          onDelete={
            draft.id
              ? async () => {
                  if (draft.id) await deleteRecurrence(draft.id);
                }
              : undefined
          }
        />
      ) : null}
    </Screen>
  );
};

export default RecurringScreen;
