import { useState } from 'react';
import { useSettled } from '@/hooks/useSettled';
import { useTranslation } from 'react-i18next';

import { SearchBar } from '@/components/choice/SearchBar';
import { ScreenList } from '@/components/layout/ScreenList';
import { DrawerScreen } from '@/components/layout/DrawerScreen';
import { EmptyState } from '@/components/states/EmptyState';
import { LoadingState } from '@/components/states/LoadingState';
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
  const [draft, setDraft] = useState<TagDraft | null>(null);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');

  const draftId = draft?.id ?? null;

  const settled = useSettled();

  const { data } = useLiveData(
    () => tagListQuery(),
    ['tags', 'transaction_tags'],
    [],
    settled,
  );

  const { data: linkedRows } = useLiveData(
    () => transactionsForTagQuery(draftId ?? ''),
    ['transaction_tags', 'transactions'],
    [draftId],
  );

  const needle = query.trim().toLowerCase();
  const rows = (data ?? []).filter((row) =>
    needle ? row.name.toLowerCase().includes(needle) : true,
  );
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
    <DrawerScreen
      padded={false}
      title={t('settings.tags')}
      headerBelow={
        <SearchBar
          inline
          value={query}
          placeholder={t('common.search')}
          clearLabel={t('common.close')}
          createLabel={t('tags.new')}
          onChange={setQuery}
          onCreate={() => {
            setError('');
            setDraft(emptyTagDraft());
          }}
        />
      }
    >
      {data === undefined ? (
        <LoadingState />
      ) : rows.length === 0 ? (
        <EmptyState
          icon="Tags"
          title={t('tags.empty')}
          hint={t('tags.emptyHint')}
        />
      ) : (
        <ScreenList
          data={rows}
          keyExtractor={(item) => item.id}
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
