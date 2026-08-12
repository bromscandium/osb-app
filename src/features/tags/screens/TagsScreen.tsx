import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList } from 'react-native';

import { Fab } from '@/components/feedback/Fab';
import { SPACE } from '@/config/spacing';
import { useListBottomSpace } from '@/hooks/useListBottomSpace';
import { DrawerScreen } from '@/components/layout/DrawerScreen';
import { EmptyState } from '@/components/states/EmptyState';
import { asIconName } from '@/components/icons/names';
import { useLiveData } from '@/hooks/useLiveData';
import {
  archiveTag,
  createTag,
  deleteTag,
  restoreTag,
  tagListQuery,
  transactionsForTagQuery,
  updateTag,
} from '@/lib/db/repositories/tags';
import { TagEditor } from '../components/TagEditor';
import { EntityRow } from '@/components/rows/EntityRow';
import { emptyTagDraft, type TagDraft } from '../domain/draft';

const TagsScreen = () => {
  const { t, i18n } = useTranslation();
  const bottomSpace = useListBottomSpace();
  const [draft, setDraft] = useState<TagDraft | null>(null);
  const [error, setError] = useState('');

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
  const linked = draftId ? (linkedRows ?? []) : [];

  const patch = (values: Partial<TagDraft>) =>
    setDraft((current) => (current ? { ...current, ...values } : current));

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
      name: draft.name.trim(),
      color: draft.color,
      icon: draft.icon,
    };

    await (draft.id ? updateTag(draft.id, values) : createTag(values));
    setDraft(null);
  };

  return (
    <DrawerScreen padded={false} title={t('settings.tags')}>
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
          contentContainerStyle={{
            paddingHorizontal: SPACE.screenX,
            paddingBottom: bottomSpace,
          }}
          scrollIndicatorInsets={{ bottom: bottomSpace }}
          renderItem={({ item }) => (
            <EntityRow
              name={item.name}
              icon={item.icon}
              color={item.color}
              fallback="Tags"
              trailing={t('tags.usage', { count: item.usage })}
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
            />
          )}
        />
      )}

      <Fab
        icon="Plus"
        label={t('tags.new')}
        onPress={() => {
          setError('');
          setDraft(emptyTagDraft());
        }}
      />

      <TagEditor
        draft={draft}
        linked={linked}
        locale={i18n.language}
        error={error}
        onChange={patch}
        onClose={() => setDraft(null)}
        onSubmit={() => void submit()}
        onArchive={() => retire(archiveTag)}
        onRestore={() => retire(restoreTag)}
        onDelete={() => retire(deleteTag)}
      />
    </DrawerScreen>
  );
};

export default TagsScreen;
