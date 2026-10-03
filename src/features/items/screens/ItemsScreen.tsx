import { useMemo, useState } from 'react';
import { useSettled } from '@/hooks/useSettled';
import { useTranslation } from 'react-i18next';

import { ListFooterLoader } from '@/components/feedback/ListFooterLoader';
import { ScreenList } from '@/components/layout/ScreenList';
import { DrawerScreen } from '@/components/layout/DrawerScreen';
import { EntityRow } from '@/components/rows/EntityRow';
import {
  activeItemFilterCount,
  emptyItemFilter,
  type ItemFilter,
} from '@/features/items/domain/filter';
import { ItemFilterSheet } from '../components/ItemFilterSheet';
import { EmptyState } from '@/components/states/EmptyState';
import { LoadingState } from '@/components/states/LoadingState';
import { SearchBar } from '@/components/choice/SearchBar';
import { categoryLabel } from '@/features/categories/domain/system';
import { categoryPickerSections as toCategorySections } from '@/features/categories/domain/tree';
import { useLiveData } from '@/hooks/useLiveData';
import { useVisibleCount } from '@/hooks/useVisibleCount';
import { type CategoryKind } from '@/lib/db';
import { categoryListQuery } from '@/lib/db/repositories/categories';
import {
  archiveItem,
  createItem,
  itemNamed,
  deleteItem,
  itemPageQuery,
  restoreItem,
  updateItem,
} from '@/lib/db/repositories/items';
import { ItemEditor } from '../components/ItemEditor';
import { emptyItemDraft, NO_CATEGORY, type ItemDraft } from '../domain/draft';
import { priceOf, shownPrice } from '../domain/price';

const ItemsScreen = () => {
  const { t } = useTranslation();

  const settled = useSettled();

  const { data: categoryRows } = useLiveData(
    () => categoryListQuery(),
    ['categories'],
    [],
    settled,
  );

  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<ItemFilter>(emptyItemFilter);
  const [filtering, setFiltering] = useState(false);
  const [draft, setDraft] = useState<ItemDraft | null>(null);
  const [error, setError] = useState('');
  const [kind, setKind] = useState<CategoryKind>('expense');

  const narrowing = `${query}|${filter.kind}|${filter.order}|${String(filter.atLeast)}`;
  const { shown, showMore } = useVisibleCount(narrowing);

  const { data } = useLiveData(
    () => itemPageQuery(filter, query, shown + 1),
    ['items', 'transaction_items', 'transactions', 'categories'],
    [narrowing, shown],
    settled,
  );

  const held = data ?? [];
  const rows = held.slice(0, shown);
  const more = held.length > shown;

  const categorySections = useMemo(
    () => [
      {
        key: 'none',
        title: t('items.noCategory'),
        data: [{ value: NO_CATEGORY, label: t('items.noCategory') }],
      },
      ...toCategorySections(categoryRows ?? [], kind, (id, name) =>
        categoryLabel(id, name, t),
      ),
    ],
    [categoryRows, kind, t],
  );

  const patch = (values: Partial<ItemDraft>) =>
    setDraft((current) => (current ? { ...current, ...values } : current));

  const retire = (action: (id: string) => Promise<unknown>) => {
    const id = draft?.id;
    if (!id) return;

    void action(id).then(() => setDraft(null));
  };

  const submit = async () => {
    if (!draft) return;

    if (!draft.name.trim()) {
      setError(t('items.errors.name'));
      return;
    }

    if (await itemNamed(draft.name, draft.id)) {
      setError(t('items.errors.taken'));
      return;
    }

    const values = {
      name: draft.name,
      amount: priceOf(draft.amount),
      defaultCategoryId: draft.defaultCategoryId,
    };

    await (draft.id ? updateItem(draft.id, values) : createItem(values));
    setDraft(null);
  };

  return (
    <DrawerScreen
      padded={false}
      title={t('settings.items')}
      headerBelow={
        <SearchBar
          inline
          value={query}
          placeholder={t('common.search')}
          clearLabel={t('common.close')}
          createLabel={t('items.new')}
          filterCount={activeItemFilterCount(filter)}
          filterLabel={t('transactions.filters')}
          onOpenFilters={() => setFiltering(true)}
          onChange={setQuery}
          onCreate={() => {
            setError('');
            setDraft(emptyItemDraft());
          }}
        />
      }
    >
      {data === undefined ? (
        <LoadingState />
      ) : rows.length === 0 ? (
        <EmptyState
          icon="Users"
          title={t('items.empty')}
          hint={t('items.emptyHint')}
        />
      ) : (
        <ScreenList
          data={rows}
          keyExtractor={(item) => item.id}
          initialNumToRender={12}
          maxToRenderPerBatch={12}
          windowSize={7}
          removeClippedSubviews
          onEndReachedThreshold={0.4}
          onEndReached={showMore}
          ListFooterComponent={<ListFooterLoader visible={more} />}
          renderItem={({ item }) => (
            <EntityRow
              name={item.name}
              subtitle={[
                item.defaultCategoryName,
                t('items.usage', { count: item.usage }),
              ]
                .filter(Boolean)
                .join(' · ')}
              fallback="Users"
              onPress={() =>
                setDraft({
                  id: item.id,
                  name: item.name,
                  amount: shownPrice(item.amount),
                  defaultCategoryId: item.defaultCategoryId,
                  archived: Boolean(item.archived),
                  usage: item.usage,
                })
              }
            />
          )}
        />
      )}

      <ItemFilterSheet
        visible={filtering}
        filter={filter}
        onChange={setFilter}
        onClose={() => setFiltering(false)}
      />

      <ItemEditor
        draft={draft}
        kind={kind}
        categorySections={categorySections}
        error={error}
        onKindChange={setKind}
        onChange={patch}
        onClose={() => setDraft(null)}
        onSubmit={() => void submit()}
        onArchive={() => retire(archiveItem)}
        onRestore={() => retire(restoreItem)}
        onDelete={() => retire(deleteItem)}
      />
    </DrawerScreen>
  );
};

export default ItemsScreen;
