import { useLiveQuery } from '@/lib/db/live';
import { useBottomSpace } from '@/components/navigation/BottomSpace';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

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
      readonly { id: string; name: string; color: string | null }[] | undefined,
    id: string | null,
  ) => {
    const found = (list ?? []).find((one) => one.id === id);

    return found ? { text: found.name, color: found.color } : null;
  };
  const [query, setQuery] = useState('');

  const needle = query.trim().toLowerCase();
  const rows = (data ?? []).filter((row) => {
    if (!needle) return true;

    const template = row.template as RecurrenceTemplate;

    return `${template.note ?? ''} ${row.frequency}`
      .toLowerCase()
      .includes(needle);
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

            return (
              <Pressable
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
                className="border-b border-border py-3 active:opacity-70"
              >
                <View className={`flex-row items-center ${LAYOUT.inlineGap}`}>
                  <View className="flex-1">
                    <Text>{template.note ?? t('recurring.untitled')}</Text>
                    <Text variant="caption" numberOfLines={1}>
                      {[
                        pieceOf(categoryRows, template.categoryId),
                        pieceOf(accountRows, template.accountId),
                        {
                          text: item.nextRunAt
                            ? t('recurring.next', {
                                date: new Intl.DateTimeFormat(i18n.language, {
                                  dateStyle: 'medium',
                                }).format(new Date(item.nextRunAt)),
                              })
                            : t('recurring.finished'),
                          color: null,
                        },
                      ]
                        .filter((piece) => piece !== null)
                        .map((piece, at) => (
                          <Text key={piece.text} variant="caption">
                            {at > 0 ? ' · ' : ''}
                            <Text
                              variant="caption"
                              style={
                                piece.color ? { color: piece.color } : undefined
                              }
                            >
                              {piece.text}
                            </Text>
                          </Text>
                        ))}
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
              </Pressable>
            );
          }}
        />
      )}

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
