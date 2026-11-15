import { useLocalSearchParams, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { asIconName } from '@/components/icons/names';
import { Loader } from '@/components/feedback/Loader';
import { Screen } from '@/components/layout/Screen';
import { Stack } from '@/components/layout/Stack';
import { Confirm } from '@/components/overlays/Confirm';
import { EmptyState } from '@/components/states/EmptyState';
import { ArchiveActions } from '@/components/actions/ArchiveActions';
import { isSystemCategory } from '@/features/categories/domain/system';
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
  const [removing, setRemoving] = useState(false);
  const save = useRef<(() => void) | null>(null);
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

  const system = isSystemCategory(data.id);

  return (
    <Screen
      scroll
      back
      title={t('categories.edit')}
      action={
        <ArchiveActions
          archived={Boolean(data.archived)}
          archiveLabel={t('categories.archive')}
          onSave={() => save.current?.()}
          onArchive={
            system
              ? undefined
              : () =>
                  void (
                    data.archived
                      ? restoreCategory(data.id)
                      : archiveCategory(data.id)
                  ).then(() => router.back())
          }
          onRemove={system ? undefined : () => setRemoving(true)}
        />
      }
    >
      <Stack>
        <CategoryForm
          bindSubmit={(run) => {
            save.current = run;
          }}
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
        />
      </Stack>

      <Confirm
        visible={removing}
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
