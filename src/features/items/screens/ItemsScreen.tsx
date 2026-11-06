import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { ListFooterLoader } from '@/components/feedback/ListFooterLoader';
import { SearchBar } from '@/components/choice/SearchBar';
import { DrawerScreen } from '@/components/layout/DrawerScreen';
import { ScreenList } from '@/components/layout/ScreenList';
import { EntityRow } from '@/components/rows/EntityRow';
import { PairBadge } from '@/components/rows/PairBadge';
import { EmptyState } from '@/components/states/EmptyState';
import { LoadingState } from '@/components/states/LoadingState';
import { useLiveData } from '@/hooks/useLiveData';
import { useSettled } from '@/hooks/useSettled';
import { useVisibleCount } from '@/hooks/useVisibleCount';
import { itemPageQuery } from '@/lib/db/repositories/items';

const ItemsScreen = () => {
  const { t } = useTranslation();
  const settled = useSettled();

  const [query, setQuery] = useState('');
  const { shown, showMore } = useVisibleCount(query);

  const { data } = useLiveData(
    () => itemPageQuery(query, shown + 1),
    ['items', 'transaction_items', 'transactions', 'categories', 'accounts'],
    [query, shown],
    { enabled: settled },
  );

  const held = data ?? [];
  const rows = held.slice(0, shown);
  const more = held.length > shown;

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
          onChange={setQuery}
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
          onEndReachedThreshold={0.4}
          onEndReached={more ? showMore : undefined}
          ListFooterComponent={<ListFooterLoader visible={more} />}
          renderItem={({ item, index }) => (
            <EntityRow
              list="items"
              index={index}
              name={item.name}
              fallback="Users"
              leading={
                <PairBadge
                  from={{
                    name: item.categoryName ?? item.name,
                    icon: item.categoryIcon,
                    color: item.categoryColor,
                  }}
                  to={{
                    name: item.accountName ?? item.name,
                    icon: item.accountIcon,
                    color: item.accountColor,
                  }}
                  fallback="Shapes"
                />
              }
            />
          )}
        />
      )}
    </DrawerScreen>
  );
};

export default ItemsScreen;
