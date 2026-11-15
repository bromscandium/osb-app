import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { SearchBar } from '@/components/choice/SearchBar';
import { DrawerScreen } from '@/components/layout/DrawerScreen';
import { ScreenList } from '@/components/layout/ScreenList';
import { EntityRow } from '@/components/rows/EntityRow';
import { EmptyState } from '@/components/states/EmptyState';
import { LoadingState } from '@/components/states/LoadingState';
import { useLiveData } from '@/hooks/useLiveData';
import { useSettled } from '@/hooks/useSettled';
import { tagListQuery } from '@/lib/db/repositories/tags';

const TagsScreen = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const [query, setQuery] = useState('');
  const settled = useSettled();

  const { data } = useLiveData(() => tagListQuery(), ['tags'], [], {
    enabled: settled,
  });

  const needle = query.trim().toLowerCase();
  const rows = (data ?? []).filter((row) =>
    needle ? row.name.toLowerCase().includes(needle) : true,
  );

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
          onCreate={() => router.push('/tag/new')}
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
          renderItem={({ item, index }) => (
            <EntityRow
              list="tags"
              index={index}
              name={item.name}
              icon={item.icon}
              color={item.color}
              fallback="Tags"
              onPress={() => router.push(`/tag/${item.id}`)}
            />
          )}
        />
      )}
    </DrawerScreen>
  );
};

export default TagsScreen;
