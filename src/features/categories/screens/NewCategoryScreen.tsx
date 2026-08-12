import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { Screen } from '@/components/layout/Screen';
import { CategoryForm } from '@/features/categories/components/CategoryForm';
import { createCategory } from '@/lib/db/repositories/categories';

const NewCategoryScreen = () => {
  const { t } = useTranslation();
  const router = useRouter();

  return (
    <Screen scroll back title={t('categories.new')}>
      <CategoryForm
        submitLabel={t('common.save')}
        initial={{
          archived: false,
          name: '',
          description: '',
          kind: 'expense',
          parentId: null,
          icon: null,
          color: null,
        }}
        onSubmit={async (values) => {
          await createCategory(values);
          router.back();
        }}
      />
    </Screen>
  );
};

export default NewCategoryScreen;
