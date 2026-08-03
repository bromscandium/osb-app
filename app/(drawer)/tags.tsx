import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useTranslation } from 'react-i18next';
import { FlatList, View } from 'react-native';

import { Screen } from '@/components/layout/screen';
import { EmptyState } from '@/components/states/empty-state';
import { Text } from '@/components/ui/text';
import { db, tags } from '@/lib/db';

const TagsScreen = () => {
  const { t } = useTranslation();
  const { data } = useLiveQuery(db.select().from(tags));
  const rows = data ?? [];

  return (
    <Screen>
      {rows.length === 0 ? (
        <EmptyState
          icon="Tags"
          title={t('tags.empty')}
          hint={t('tags.emptyHint')}
        />
      ) : (
        <FlatList
          data={rows}
          keyExtractor={(item) => item.id}
          contentContainerClassName="px-4 pb-8"
          renderItem={({ item }) => (
            <View className="border-b border-border py-3">
              <Text>{item.name}</Text>
            </View>
          )}
        />
      )}
    </Screen>
  );
};

export default TagsScreen;
