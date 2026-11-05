import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { Screen } from '@/components/layout/Screen';
import { TagForm } from '@/features/tags/components/TagForm';
import { createTag } from '@/lib/db/repositories/tags';

const NewTagScreen = () => {
  const { t } = useTranslation();
  const router = useRouter();

  return (
    <Screen scroll back title={t('tags.new')}>
      <TagForm
        submitLabel={t('common.save')}
        initial={{ archived: false, name: '', icon: null, color: null }}
        onSubmit={async (values) => {
          await createTag(values);
          router.back();
        }}
      />
    </Screen>
  );
};

export default NewTagScreen;
