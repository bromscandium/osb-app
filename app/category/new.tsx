import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { Screen } from '@/components/layout/screen';
import { CategoryForm } from '@/features/categories/CategoryForm';
import { createCategory } from '@/features/categories/queries';

const NewCategoryScreen = () => {
  const { t } = useTranslation();
  const router = useRouter();

  return (
    <Screen scroll back title={t('categories.new')} className="px-4">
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
