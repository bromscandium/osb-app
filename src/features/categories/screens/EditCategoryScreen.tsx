import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { asIconName } from '@/components/icons/names';
import { Loader } from '@/components/feedback/Loader';
import { Screen } from '@/components/layout/Screen';
import { Stack } from '@/components/layout/Stack';
import { Confirm } from '@/components/overlays/Confirm';
import { Button } from '@/components/ui/Button';
import { useFilterStore } from '@/store/filters';
import { EmptyState } from '@/components/states/EmptyState';
import { CategoryForm } from '@/features/categories/components/CategoryForm';
import { useLiveData } from '@/hooks/useLiveData';
import {
  archiveCategory,
  deleteCategory,
  restoreCategory,
  categoryQuery,
  updateCategory,
} from '@/lib/db/repositories/categories';

const EditCategoryScreen = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const patchFilter = useFilterStore((state) => state.patch);
  const [removing, setRemoving] = useState(false);
  const { id } = useLocalSearchParams<{ id: string }>();

  const { data: rows } = useLiveData(
    () => categoryQuery(id),
    ['categories'],
    [id],
  );
  const data = rows?.[0] ?? null;

  if (rows === undefined) {
    return (
      <Screen>
        <View className="flex-1 items-center justify-center">
          <Loader />
        </View>
      </Screen>
    );
  }

  if (!data) {
    return (
      <Screen back title={t('categories.edit')}>
        <EmptyState icon="Shapes" title={t('categories.empty')} />
      </Screen>
    );
  }

  return (
    <Screen scroll back title={t('categories.edit')}>
      <Stack>
        <Button
          variant="outline"
          label={t('common.viewTransactions')}
          onPress={() => {
            patchFilter({ categoryIds: [data.id] });
            router.push('/');
          }}
        />

        <CategoryForm
          submitLabel={t('common.save')}
          excludeId={data.id}
          initial={{
            archived: Boolean(data.archived),
            name: data.name,
            description: data.description ?? '',
            kind: data.kind,
            parentId: data.parentId,
            icon: asIconName(data.icon),
            color: data.color,
          }}
          onSubmit={async (values) => {
            await updateCategory(data.id, values);
            router.back();
          }}
          onRestore={async () => {
            await restoreCategory(data.id);
            router.back();
          }}
          onArchive={async () => {
            await archiveCategory(data.id);
            router.back();
          }}
          onDelete={() => setRemoving(true)}
        />
      </Stack>

      <Confirm
        visible={removing}
        title={data.name}
        hint={t('categories.deleteHint')}
        confirmLabel={t('common.delete')}
        cancelLabel={t('common.cancel')}
        destructive
        onCancel={() => setRemoving(false)}
        onConfirm={async () => {
          setRemoving(false);
          await deleteCategory(data.id);
          router.back();
        }}
      />
    </Screen>
  );
};

export default EditCategoryScreen;
