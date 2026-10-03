import { useLiveQuery } from '@/lib/db/live';
import { SlideTabs } from '@/components/choice/SlideTabs';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { CategoryTreeRow } from '../components/CategoryTreeRow';
import { View } from 'react-native';

import { IconButton } from '@/components/ui/IconButton';
import { ScreenSectionList } from '@/components/layout/ScreenList';
import { DrawerScreen } from '@/components/layout/DrawerScreen';
import { EmptyState } from '@/components/states/EmptyState';
import { LoadingState } from '@/components/states/LoadingState';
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

  const { data, ready } = useLiveQuery(categoryListQuery());

  const byKind = useMemo(
    () =>
      categoryKinds.map((value) =>
        toCategorySections(data ?? [], value, showArchived),
      ),
    [data, showArchived],
  );

  return (
    <DrawerScreen
      padded={false}
      title={t('settings.categories')}
      action={
        <View className="flex-row items-center gap-2">
          <IconButton
            icon="Archive"
            label={t('common.archived')}
            tone={showArchived ? theme.primary : theme.mutedForeground}
            selected={showArchived}
            onPress={() => setShowArchived((current) => !current)}
          />

          <IconButton
            icon="Plus"
            label={t('categories.new')}
            tone={theme.primary}
            onPress={() => router.push('/category/new')}
          />
        </View>
      }
    >
      <SlideTabs
        value={kind}
        onChange={setKind}
        tabs={categoryKinds.map((value) => ({
          value,
          label: t(`categories.kinds.${value}`),
        }))}
      >
        {byKind.map((sections, index) => (
          <View key={categoryKinds[index]} className="flex-1">
            {!ready ? (
              <LoadingState />
            ) : sections.length === 0 ? (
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
      </SlideTabs>
    </DrawerScreen>
  );
};

export default CategoriesScreen;
