import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { asIconName } from '@/components/icons/names';
import { Loader } from '@/components/feedback/Loader';
import { Screen } from '@/components/layout/Screen';
import { Confirm } from '@/components/overlays/Confirm';
import { EmptyState } from '@/components/states/EmptyState';
import { TagForm } from '@/features/tags/components/TagForm';
import { useLiveData } from '@/hooks/useLiveData';
import {
  archiveTag,
  deleteTag,
  restoreTag,
  tagQuery,
  updateTag,
} from '@/lib/db/repositories/tags';

const EditTagScreen = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const [removing, setRemoving] = useState(false);
  const { id } = useLocalSearchParams<{ id: string }>();

  const { data: rows } = useLiveData(() => tagQuery(id), ['tags'], [id]);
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
      <Screen back title={t('tags.edit')}>
        <EmptyState icon="Tags" title={t('tags.empty')} />
      </Screen>
    );
  }

  return (
    <Screen scroll back title={t('tags.edit')}>
      <TagForm
        submitLabel={t('common.save')}
        initial={{
          archived: Boolean(data.archived),
          name: data.name,
          icon: asIconName(data.icon),
          color: data.color,
        }}
        onSubmit={async (values) => {
          await updateTag(data.id, values);
          router.back();
        }}
        onRestore={async () => {
          await restoreTag(data.id);
          router.back();
        }}
        onArchive={async () => {
          await archiveTag(data.id);
          router.back();
        }}
        onDelete={() => setRemoving(true)}
      />

      <Confirm
        visible={removing}
        destructive
        onCancel={() => setRemoving(false)}
        onConfirm={async () => {
          setRemoving(false);
          await deleteTag(data.id);
          router.back();
        }}
      />
    </Screen>
  );
};

export default EditTagScreen;
