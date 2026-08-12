import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useRouter } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { CategoryTreeRow } from '../components/CategoryTreeRow';
import { Pressable, View } from 'react-native';
import PagerView from 'react-native-pager-view';

import { Icon } from '@/components/icons/Icon';
import { Fab } from '@/components/feedback/Fab';
import { Segmented } from '@/components/choice/Segmented';
import { SearchBar } from '@/components/choice/SearchBar';
import { ScreenSectionList } from '@/components/layout/ScreenList';
import { DrawerScreen } from '@/components/layout/DrawerScreen';
import { EmptyState } from '@/components/states/EmptyState';
import { categoryListQuery } from '@/lib/db/repositories/categories';
import { categoryLabel } from '@/features/categories/domain/system';
import { toCategorySections } from '@/features/categories/domain/tree';
import { categoryKinds, type CategoryKind } from '@/lib/db';
import { useTheme } from '@/lib/theme';

const CategoriesScreen = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const theme = useTheme();

  const [kind, setKind] = useState<CategoryKind>('expense');
  const [showArchived, setShowArchived] = useState(false);
  const [query, setQuery] = useState('');

  const pager = useRef<PagerView>(null);
  const { data } = useLiveQuery(categoryListQuery);

  const byKind = useMemo(() => {
    const needle = query.trim().toLowerCase();

    return categoryKinds.map((value) => {
      const sections = toCategorySections(data ?? [], value, showArchived);
      if (!needle) return sections;

      return sections
        .map((section) => ({
          ...section,
          data: section.data.filter((row) =>
            row.category.name.toLowerCase().includes(needle),
          ),
        }))
        .filter(
          (section) =>
            section.data.length > 0 ||
            section.title.toLowerCase().includes(needle),
        );
    });
  }, [data, showArchived, query]);

  return (
    <DrawerScreen
      padded={false}
      title={t('settings.categories')}
      action={
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('common.archived')}
          accessibilityState={{ selected: showArchived }}
          onPress={() => setShowArchived((current) => !current)}
          className="h-11 w-11 items-center justify-center rounded-lg active:opacity-70"
        >
          <Icon
            name="Archive"
            size={20}
            color={showArchived ? theme.primary : theme.mutedForeground}
          />
        </Pressable>
      }
      headerBelow={
        <Segmented
          value={kind}
          onChange={(value) => {
            setKind(value);
            pager.current?.setPage(categoryKinds.indexOf(value));
          }}
          options={categoryKinds.map((value) => ({
            value,
            label: t(`categories.kinds.${value}`),
          }))}
        />
      }
    >
      <PagerView
        ref={pager}
        style={{ flex: 1 }}
        initialPage={categoryKinds.indexOf(kind)}
        onPageSelected={(event) => {
          const next = categoryKinds[event.nativeEvent.position];
          if (next) setKind(next);
        }}
      >
        {byKind.map((sections, index) => (
          <View key={categoryKinds[index]} className="flex-1">
            {sections.length === 0 ? (
              <EmptyState
                icon="Shapes"
                title={t('categories.empty')}
                hint={t('categories.emptyHint')}
              />
            ) : (
              <ScreenSectionList
                sections={sections}
                keyExtractor={(item) => item.category.id}
                stickySectionHeadersEnabled
                renderSectionHeader={({ section }) => (
                  <CategoryTreeRow
                    heading
                    name={categoryLabel(section.key, section.title, t)}
                    subtitle={
                      section.description ??
                      t('categories.childCount', { count: section.data.length })
                    }
                    trailing={t('categories.topLevel')}
                    icon={section.icon}
                    color={section.color}
                    onPress={() => router.push(`/category/${section.key}`)}
                  />
                )}
                renderItem={({ item }) => (
                  <CategoryTreeRow
                    name={categoryLabel(
                      item.category.id,
                      item.category.name,
                      t,
                    )}
                    subtitle={item.category.description}
                    trailing={t('categories.level', { level: item.depth })}
                    icon={item.category.icon}
                    color={item.category.color}
                    depth={item.depth - 1}
                    onPress={() => router.push(`/category/${item.category.id}`)}
                  />
                )}
              />
            )}
          </View>
        ))}
      </PagerView>

      <SearchBar
        value={query}
        placeholder={t('common.search')}
        clearLabel={t('common.close')}
        onChange={setQuery}
      />

      <Fab
        icon="Plus"
        label={t('categories.new')}
        onPress={() => router.push('/category/new')}
      />
    </DrawerScreen>
  );
};

export default CategoriesScreen;
