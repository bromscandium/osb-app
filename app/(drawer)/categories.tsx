import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, SectionList, View } from 'react-native';

import { CustomEntityBadge } from '@/components/customs/CustomEntityBadge';
import { CustomFab } from '@/components/customs/CustomFab';
import { DrawerScreen } from '@/components/layout/drawer-screen';
import { EmptyState } from '@/components/states/empty-state';
import { Text } from '@/components/ui/text';
import { categoryLabel } from '@/features/categories/system';
import { toCategorySections } from '@/features/categories/tree';
import { categoryListQuery } from '@/features/categories/queries';

const CategoriesScreen = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const { data } = useLiveQuery(categoryListQuery);
  const sections = useMemo(() => toCategorySections(data ?? []), [data]);

  return (
    <DrawerScreen title={t('settings.categories')}>
      {sections.length === 0 ? (
        <EmptyState
          icon="Shapes"
          title={t('categories.empty')}
          hint={t('categories.emptyHint')}
        />
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={(item) => item.id}
          contentContainerClassName="px-4 pb-28"
          stickySectionHeadersEnabled={false}
          renderSectionHeader={({ section }) => (
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push(`/category/${section.key}`)}
              className="flex-row items-center gap-3 bg-background pb-2 pt-5 active:opacity-70"
            >
              <CustomEntityBadge
                name={categoryLabel(section.key, section.title, t)}
                icon={section.icon}
                color={section.color}
                fallback="Shapes"
                size={34}
              />
              <View className="flex-1">
                <Text variant="label">
                  {categoryLabel(section.key, section.title, t)}
                </Text>
                <Text variant="caption">
                  {section.description ??
                    t('categories.childCount', { count: section.data.length })}
                </Text>
              </View>
            </Pressable>
          )}
          renderItem={({ item }) => (
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push(`/category/${item.id}`)}
              className="border-b border-border py-3 active:opacity-70"
            >
              <View className="flex-row items-center gap-3 pl-6">
                <CustomEntityBadge
                  name={categoryLabel(item.id, item.name, t)}
                  icon={item.icon}
                  color={item.color}
                  fallback="Shapes"
                  size={28}
                />
                <View className="flex-1">
                  <Text>{categoryLabel(item.id, item.name, t)}</Text>
                  {item.description ? (
                    <Text variant="caption">{item.description}</Text>
                  ) : null}
                </View>
                <Text variant="caption">
                  {t(`categories.kinds.${item.kind}`)}
                </Text>
              </View>
            </Pressable>
          )}
        />
      )}

      <CustomFab
        icon="Plus"
        label={t('categories.new')}
        onPress={() => router.push('/category/new')}
      />
    </DrawerScreen>
  );
};

export default CategoriesScreen;
