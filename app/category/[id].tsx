import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, View } from 'react-native';

import { asIconName } from '@/components/icons/names';
import { Screen } from '@/components/layout/screen';
import { BackButton } from '@/components/navigation/BackButton';
import { EmptyState } from '@/components/states/empty-state';
import { CategoryForm } from '@/features/categories/CategoryForm';
import {
  archiveCategory,
  findCategory,
  updateCategory,
} from '@/features/categories/queries';
import { useTheme } from '@/lib/theme';

const CategoryDetailScreen = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const theme = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();

  const { data, isPending } = useQuery({
    queryKey: ['category', id],
    queryFn: () => findCategory(id),
  });

  if (isPending) {
    return (
      <Screen>
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color={theme.primary} />
        </View>
      </Screen>
    );
  }

  if (!data) {
    return (
      <Screen
        leading={<BackButton label={t('common.back')} />}
        title={t('categories.edit')}
      >
        <EmptyState icon="Shapes" title={t('categories.empty')} />
      </Screen>
    );
  }

  return (
    <Screen
      scroll
      leading={<BackButton label={t('common.back')} />}
      title={t('categories.edit')}
      className="px-4"
    >
      <CategoryForm
        submitLabel={t('common.save')}
        excludeId={data.id}
        initial={{
          name: data.name,
          kind: data.kind,
          parentId: data.parentId,
          icon: asIconName(data.icon),
          color: data.color,
        }}
        onSubmit={async (values) => {
          await updateCategory(data.id, values);
          router.back();
        }}
        onArchive={async () => {
          await archiveCategory(data.id);
          router.back();
        }}
      />
    </Screen>
  );
};

export default CategoryDetailScreen;
