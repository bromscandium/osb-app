import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useRouter } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, SectionList, View } from 'react-native';
import PagerView from 'react-native-pager-view';

import { Icon } from '@/components/icons/icon';
import { CustomEntityBadge } from '@/components/customs/CustomEntityBadge';
import { CustomFab } from '@/components/customs/CustomFab';
import { CustomSegmented } from '@/components/customs/CustomSegmented';
import { DrawerScreen } from '@/components/layout/drawer-screen';
import { EmptyState } from '@/components/states/empty-state';
import { Text } from '@/components/ui/text';
import { categoryListQuery } from '@/features/categories/queries';
import { categoryLabel } from '@/features/categories/system';
import { toCategorySections } from '@/features/categories/tree';
import { categoryKinds, type CategoryKind } from '@/lib/db';
import { LAYOUT } from '@/lib/spacing';
import { useTheme } from '@/lib/theme';

const INDENT_PER_LEVEL = 18;

const CategoriesScreen = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const theme = useTheme();

  const [kind, setKind] = useState<CategoryKind>('expense');
  const [showArchived, setShowArchived] = useState(false);

  const pager = useRef<PagerView>(null);
  const { data } = useLiveQuery(categoryListQuery);

  const byKind = useMemo(
    () =>
      categoryKinds.map((value) =>
        toCategorySections(data ?? [], value, showArchived),
      ),
    [data, showArchived],
  );

  return (
    <DrawerScreen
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
        <CustomSegmented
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
              <SectionList
                sections={sections}
                keyExtractor={(item) => item.category.id}
                contentContainerClassName="px-4 pb-28"
                stickySectionHeadersEnabled={false}
                renderSectionHeader={({ section }) => (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => router.push(`/category/${section.key}`)}
                    className={`flex-row items-center bg-background pb-2 pt-5 active:opacity-70 ${LAYOUT.inlineGap}`}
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
                          t('categories.childCount', {
                            count: section.data.length,
                          })}
                      </Text>
                    </View>
                    <Text variant="caption">{t('categories.topLevel')}</Text>
                  </Pressable>
                )}
                renderItem={({ item }) => (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => router.push(`/category/${item.category.id}`)}
                    className="border-b border-border py-3 active:opacity-70"
                  >
                    <View
                      className={`flex-row items-center ${LAYOUT.inlineGap}`}
                      style={{
                        paddingLeft: (item.depth - 1) * INDENT_PER_LEVEL,
                      }}
                    >
                      <CustomEntityBadge
                        name={categoryLabel(
                          item.category.id,
                          item.category.name,
                          t,
                        )}
                        icon={item.category.icon}
                        color={item.category.color}
                        fallback="Shapes"
                        size={28}
                      />
                      <View className="flex-1">
                        <Text>
                          {categoryLabel(
                            item.category.id,
                            item.category.name,
                            t,
                          )}
                        </Text>
                        {item.category.description ? (
                          <Text variant="caption">
                            {item.category.description}
                          </Text>
                        ) : null}
                      </View>
                      <Text variant="caption">
                        {item.parentName
                          ? t('categories.inside', {
                              parent: categoryLabel(
                                item.category.parentId ?? '',
                                item.parentName,
                                t,
                              ),
                            })
                          : t('categories.topLevel')}
                      </Text>
                    </View>
                  </Pressable>
                )}
              />
            )}
          </View>
        ))}
      </PagerView>

      <CustomFab
        icon="Plus"
        label={t('categories.new')}
        onPress={() => router.push('/category/new')}
      />
    </DrawerScreen>
  );
};

export default CategoriesScreen;
