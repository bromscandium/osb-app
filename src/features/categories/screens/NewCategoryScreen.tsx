import { useRouter } from 'expo-router';
import { useRef } from 'react';
import { useTranslation } from 'react-i18next';

import { ArchiveActions } from '@/components/actions/ArchiveActions';

import { Screen } from '@/components/layout/Screen';
import { CategoryForm } from '@/features/categories/components/CategoryForm';
import { createCategory } from '@/lib/db/repositories/categories';

const NewCategoryScreen = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const save = useRef<(() => void) | null>(null);

  return (
    <Screen
      scroll
      back
      title={t('categories.new')}
      action={
        <ArchiveActions archived={false} onSave={() => save.current?.()} />
      }
    >
      <CategoryForm
        bindSubmit={(run) => {
          save.current = run;
        }}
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
