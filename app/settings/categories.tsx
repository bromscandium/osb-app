import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { Stack } from 'expo-router';
import { Shapes } from 'lucide-react-native';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { SectionList, View } from 'react-native';

import { EmptyState } from '@/components/states/empty-state';
import { Text } from '@/components/ui/text';
import { toCategorySections } from '@/features/categories/tree';
import { categories, db } from '@/lib/db';

const CategoriesScreen = () => {
  const { t } = useTranslation();
  const { data } = useLiveQuery(db.select().from(categories));
  const sections = useMemo(() => toCategorySections(data ?? []), [data]);

  return (
    <>
      <Stack.Screen options={{ title: t('settings.categories') }} />
      {sections.length === 0 ? (
        <EmptyState
          icon={Shapes}
          title={t('categories.empty')}
          hint={t('categories.emptyHint')}
        />
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={(item) => item.id}
          contentContainerClassName="px-4 pb-8"
          renderSectionHeader={({ section }) => (
            <View className="bg-background pb-1 pt-4">
              <Text variant="label" tone="muted">
                {section.title}
              </Text>
            </View>
          )}
          renderItem={({ item }) => (
            <View className="border-b border-border py-3">
              <Text>{item.name}</Text>
            </View>
          )}
        />
      )}
    </>
  );
};

export default CategoriesScreen;
