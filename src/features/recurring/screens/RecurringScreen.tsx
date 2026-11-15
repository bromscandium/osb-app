import { useLiveQuery } from '@/lib/db/live';
import { useBottomSpace } from '@/components/navigation/BottomSpace';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { SearchBar } from '@/components/choice/SearchBar';
import { useRatesStore } from '@/store/rates';
import { useFormattingStore } from '@/store/formatting';
import { useToast } from '@/components/overlays/Toast';
import { ScreenList } from '@/components/layout/ScreenList';
import { Screen } from '@/components/layout/Screen';
import { FolderBar } from '@/components/navigation/FolderBar';
import { useFolderChrome } from '@/features/navigation/hooks/useFolderChrome';
import { EmptyState } from '@/components/states/EmptyState';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import {
  RecurrenceEditor,
  type RecurrenceDraft,
} from '@/features/recurring/components/RecurrenceEditor';
import {
  createRecurrence,
  defaultStart,
  deleteRecurrence,
  postNextRun,
  recurrenceListQuery,
  skipNextRun,
  updateRecurrence,
  type RecurrenceTemplate,
} from '@/lib/db/repositories/recurrences';
import { formatMoney, fromMicros, microsFromRaw } from '@/lib/money';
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
  const toast = useToast();

  const { data } = useLiveQuery(recurrenceListQuery());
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
                    <Text variant="caption">
                      {item.nextRunAt
                        ? `${t('recurring.next', {
                            date: new Intl.DateTimeFormat(i18n.language, {
                              dateStyle: 'medium',
                            }).format(new Date(item.nextRunAt)),
                          })}`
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

                <View className="flex-row gap-2 pt-2">
                  <View className="flex-1">
                    <Button
                      variant="outline"
                      label={t('recurring.skip')}
                      onPress={() => void skipNextRun(item.id)}
                    />
                  </View>
                  <View className="flex-1">
                    <Button
                      label={t('recurring.runNow')}
                      onPress={() => {
                        void postNextRun(
                          item.id,
                          new Date(),
                          useRatesStore.getState().table,
                          useFormattingStore.getState().baseCurrency,
                        ).then((posted) =>
                          toast(
                            t('recurring.posted', { count: posted }),
                            'success',
                          ),
                        );
                      }}
                    />
                  </View>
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
