import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { Stack } from 'expo-router';
import { Tags } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { FlatList, View } from 'react-native';

import { EmptyState } from '@/components/states/empty-state';
import { Text } from '@/components/ui/text';
import { db, tags } from '@/lib/db';

const TagsScreen = () => {
  const { t } = useTranslation();
  const { data } = useLiveQuery(db.select().from(tags));

  return (
    <>
      <Stack.Screen options={{ title: t('settings.tags') }} />
      {(data ?? []).length === 0 ? (
        <EmptyState
          icon={Tags}
          title={t('tags.empty')}
          hint={t('tags.emptyHint')}
        />
      ) : (
        <FlatList
          data={data ?? []}
          keyExtractor={(item) => item.id}
          contentContainerClassName="px-4 pb-8"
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

export default TagsScreen;
