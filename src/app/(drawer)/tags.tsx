import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, Pressable, ScrollView, View } from 'react-native';

import { CustomColorField } from '@/components/customs/CustomColorField';
import { CustomIconField } from '@/components/customs/CustomIconField';
import { CustomEntityBadge } from '@/components/customs/CustomEntityBadge';
import { CustomFab } from '@/components/customs/CustomFab';
import { CustomField } from '@/components/customs/CustomField';
import { CustomOverlay } from '@/components/customs/CustomOverlay';
import { DrawerScreen } from '@/components/layout/drawer-screen';
import { EmptyState } from '@/components/states/empty-state';
import { Text } from '@/components/ui/text';
import {
  colorForName,
  isEntityColor,
} from '@/features/appearance/entity-colors';
import {
  archiveTag,
  createTag,
  deleteTag,
  restoreTag,
  tagListQuery,
  transactionsForTagQuery,
  updateTag,
} from '@/features/tags/queries';
import {
  asIconName,
  CATEGORY_ICON_NAMES,
  iconChoices,
  type IconName,
} from '@/components/icons/names';
import { formatMoney, microsFromRaw } from '@/lib/money';
import { useLiveData } from '@/lib/db/live';
import { CustomFormActions } from '@/components/customs/CustomFormActions';
import { canDelete } from '@/lib/db/retire';
import { LAYOUT } from '@/lib/spacing';

interface Draft {
  id: string | null;
  name: string;
  color: string | null;
  icon: IconName | null;
  archived: boolean;
  usage: number;
}

const TagsScreen = () => {
  const { t, i18n } = useTranslation();
  const [draft, setDraft] = useState<Draft | null>(null);
  const draftId = draft?.id ?? null;

  const { data } = useLiveData(
    () => tagListQuery,
    ['tags', 'transaction_tags'],
  );
  const { data: linkedRows } = useLiveData(
    () => transactionsForTagQuery(draftId ?? ''),
    ['transaction_tags', 'transactions'],
    [draftId],
  );

  const rows = data ?? [];
  const [error, setError] = useState('');

  const linked = draftId ? (linkedRows ?? []) : [];

  const retire = (action: (id: string) => Promise<unknown>) => {
    const id = draft?.id;
    if (!id) return;

    void action(id).then(() => setDraft(null));
  };

  const submit = async () => {
    if (!draft) return;

    if (!draft.name.trim()) {
      setError(t('tags.errors.name'));
      return;
    }

    const values = {
      name: draft.name,
      color: draft.color,
      icon: draft.icon,
    };

    if (draft.id) await updateTag(draft.id, values);
    else await createTag(values);

    setDraft(null);
  };

  return (
    <DrawerScreen title={t('settings.tags')}>
      {rows.length === 0 ? (
        <EmptyState
          icon="Tags"
          title={t('tags.empty')}
          hint={t('tags.emptyHint')}
        />
      ) : (
        <FlatList
          data={rows}
          keyExtractor={(item) => item.id}
          contentContainerClassName="px-4 pb-32"
          renderItem={({ item }) => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={item.name}
              onPress={() =>
                setDraft({
                  id: item.id,
                  name: item.name,
                  color: item.color,
                  icon: asIconName(item.icon),
                  archived: Boolean(item.archived),
                  usage: item.usage,
                })
              }
              className={`flex-row items-center border-b border-border py-3 active:opacity-70 ${LAYOUT.inlineGap}`}
            >
              <CustomEntityBadge
                name={item.name}
                icon={item.icon}
                color={item.color}
                fallback="Tags"
                size={30}
              />
              <Text className="flex-1">{item.name}</Text>
              <Text variant="caption">
                {t('tags.usage', { count: item.usage })}
              </Text>
            </Pressable>
          )}
        />
      )}

      <CustomFab
        icon="Plus"
        label={t('tags.new')}
        onPress={() => {
          setError('');
          setDraft({
            id: null,
            name: '',
            color: null,
            icon: null,
            archived: false,
            usage: 0,
          });
        }}
      />

      <CustomOverlay visible={draft !== null} onClose={() => setDraft(null)}>
        {draft ? (
          <View className={LAYOUT.fieldGap}>
            <Text variant="heading">
              {draft.id ? t('tags.edit') : t('tags.new')}
            </Text>

            <CustomField
              label={t('tags.name')}
              value={draft.name}
              autoFocus
              onChangeText={(name) =>
                setDraft((current) =>
                  current ? { ...current, name } : current,
                )
              }
            />

            <CustomIconField
              label={t('common.icon')}
              searchPlaceholder={t('common.search')}
              options={iconChoices(CATEGORY_ICON_NAMES)}
              value={draft.icon}
              color={
                isEntityColor(draft.color)
                  ? draft.color
                  : colorForName(draft.name || 'tag')
              }
              onChange={(icon) =>
                setDraft((current) =>
                  current ? { ...current, icon } : current,
                )
              }
            />

            <CustomColorField
              label={t('common.color')}
              value={
                isEntityColor(draft.color)
                  ? draft.color
                  : colorForName(draft.name || 'tag')
              }
              onChange={(color) =>
                setDraft((current) =>
                  current ? { ...current, color } : current,
                )
              }
            />

            {draft.id ? (
              <View className="gap-2">
                <Text variant="label" tone="muted">
                  {t('tags.linked')}
                </Text>

                {linked.length === 0 ? (
                  <Text variant="caption">{t('tags.noLinked')}</Text>
                ) : (
                  <ScrollView className="max-h-56">
                    {linked.map((row) => (
                      <View
                        key={row.id}
                        className={`flex-row items-center border-b border-border py-2 ${LAYOUT.inlineGap}`}
                      >
                        <View className="flex-1">
                          <Text numberOfLines={1}>
                            {row.categoryName ?? row.note ?? row.accountName}
                          </Text>
                          <Text variant="caption">
                            {new Intl.DateTimeFormat(i18n.language, {
                              dateStyle: 'medium',
                            }).format(new Date(row.occurredAt))}
                          </Text>
                        </View>

                        <Text variant="caption">
                          {formatMoney(
                            microsFromRaw(row.amount),
                            row.currency,
                            { locale: i18n.language },
                          )}
                        </Text>
                      </View>
                    ))}
                  </ScrollView>
                )}
              </View>
            ) : null}

            <CustomFormActions
              submitLabel={t('common.save')}
              onSubmit={() => void submit()}
              error={error}
              archived={draft.archived}
              archiveLabel={t('common.archive')}
              restoreLabel={t('common.restore')}
              deleteLabel={
                canDelete(draft.usage) ? t('common.delete') : undefined
              }
              onArchive={
                draft.id && !canDelete(draft.usage)
                  ? () => retire(archiveTag)
                  : undefined
              }
              onRestore={draft.id ? () => retire(restoreTag) : undefined}
              onDelete={
                draft.id && canDelete(draft.usage)
                  ? () => retire(deleteTag)
                  : undefined
              }
            />
          </View>
        ) : null}
      </CustomOverlay>
    </DrawerScreen>
  );
};

export default TagsScreen;
