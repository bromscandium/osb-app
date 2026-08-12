import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, Pressable, View } from 'react-native';

import { Fab } from '@/components/feedback/Fab';
import { useToast } from '@/components/overlays/Toast';
import { DrawerScreen } from '@/components/layout/DrawerScreen';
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
  postDueRecurrences,
  recurrenceListQuery,
  skipNextRun,
  updateRecurrence,
  type RecurrenceTemplate,
} from '@/lib/db/repositories/recurrences';
import { formatMoney, microsFromRaw } from '@/lib/money';
import { LAYOUT, SPACE } from '@/config/spacing';
import { useListBottomSpace } from '@/hooks/useListBottomSpace';

const emptyDraft = (): RecurrenceDraft => ({
  id: null,
  type: 'expense',
  amount: '',
  accountId: null,
  categoryId: null,
  note: '',
  frequency: 'monthly',
  interval: '1',
  autoPost: true,
  startsOn: defaultStart(),
});

const RecurringScreen = () => {
  const { t, i18n } = useTranslation();
  const bottomSpace = useListBottomSpace();
  const toast = useToast();

  const { data } = useLiveQuery(recurrenceListQuery);
  const rows = data ?? [];

  const [draft, setDraft] = useState<RecurrenceDraft | null>(null);

  return (
    <DrawerScreen padded={false} title={t('settings.recurring')}>
      {rows.length === 0 ? (
        <EmptyState
          icon="Repeat"
          title={t('recurring.empty')}
          hint={t('recurring.emptyHint')}
        />
      ) : (
        <FlatList
          data={rows}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{
            paddingHorizontal: SPACE.screenX,
            paddingBottom: bottomSpace,
          }}
          scrollIndicatorInsets={{ bottom: bottomSpace }}
          renderItem={({ item }) => {
            const template = item.template as RecurrenceTemplate;

            return (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={template.note ?? item.frequency}
                onPress={() =>
                  setDraft({
                    id: item.id,
                    type: template.type,
                    amount: String(Math.abs(template.amount) / 1_000_000),
                    accountId: template.accountId,
                    categoryId: template.categoryId,
                    note: template.note ?? '',
                    frequency: item.frequency,
                    interval: String(item.interval),
                    autoPost: Boolean(item.autoPost),
                    startsOn: item.startsOn,
                  })
                }
                className="border-b border-border py-3 active:opacity-70"
              >
                <View className={`flex-row items-center ${LAYOUT.inlineGap}`}>
                  <View className="flex-1">
                    <Text>{template.note ?? t('recurring.untitled')}</Text>
                    <Text variant="caption">
                      {t(`recurring.frequencies.${item.frequency}`)}
                      {item.nextRunAt
                        ? ` · ${new Intl.DateTimeFormat(i18n.language, {
                            dateStyle: 'medium',
                          }).format(new Date(item.nextRunAt))}`
                        : ` · ${t('recurring.finished')}`}
                    </Text>
                  </View>

                  <Text>
                    {formatMoney(
                      microsFromRaw(template.amount),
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
                      variant="ghost"
                      label={t('recurring.runNow')}
                      onPress={() => {
                        void postDueRecurrences().then((summary) =>
                          toast(
                            t('recurring.posted', { count: summary.posted }),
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

      <Fab
        icon="Plus"
        label={t('recurring.new')}
        onPress={() => setDraft(emptyDraft())}
      />

      {draft ? (
        <RecurrenceEditor
          visible
          draft={draft}
          onClose={() => setDraft(null)}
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
    </DrawerScreen>
  );
};

export default RecurringScreen;
