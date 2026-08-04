import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, Pressable, View } from 'react-native';

import { CustomColorField } from '@/components/customs/CustomColorField';
import { CustomEntityBadge } from '@/components/customs/CustomEntityBadge';
import { CustomFab } from '@/components/customs/CustomFab';
import { CustomField } from '@/components/customs/CustomField';
import { CustomOverlay } from '@/components/customs/CustomOverlay';
import { DrawerScreen } from '@/components/layout/drawer-screen';
import { EmptyState } from '@/components/states/empty-state';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import {
  colorForName,
  isEntityColor,
} from '@/features/appearance/entity-colors';
import {
  createTag,
  deleteTag,
  tagListQuery,
  updateTag,
} from '@/features/tags/queries';
import { LAYOUT } from '@/lib/spacing';

interface Draft {
  id: string | null;
  name: string;
  color: string | null;
}

const TagsScreen = () => {
  const { t } = useTranslation();
  const { data } = useLiveQuery(tagListQuery);
  const rows = data ?? [];

  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState('');

  const submit = async () => {
    if (!draft) return;

    if (!draft.name.trim()) {
      setError(t('tags.errors.name'));
      return;
    }

    const values = { name: draft.name, color: draft.color };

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
                setDraft({ id: item.id, name: item.name, color: item.color })
              }
              className={`flex-row items-center border-b border-border py-3 active:opacity-70 ${LAYOUT.inlineGap}`}
            >
              <CustomEntityBadge
                name={item.name}
                icon="Tags"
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
          setDraft({ id: null, name: '', color: null });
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

            {error ? (
              <Text variant="caption" tone="destructive">
                {error}
              </Text>
            ) : null}

            <Button label={t('common.save')} onPress={() => void submit()} />

            {draft.id ? (
              <Button
                variant="destructive"
                label={t('common.delete')}
                onPress={() => {
                  const id = draft.id;
                  if (!id) return;

                  void deleteTag(id).then(() => setDraft(null));
                }}
              />
            ) : null}
          </View>
        ) : null}
      </CustomOverlay>
    </DrawerScreen>
  );
};

export default TagsScreen;
