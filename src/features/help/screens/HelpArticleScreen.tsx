import { useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { SlideIn } from '@/components/motion/SlideIn';
import { Screen } from '@/components/layout/Screen';
import { EmptyState } from '@/components/states/EmptyState';
import { ArticleBody } from '@/features/help/components/ArticleBody';
import { articleById } from '@/features/help/domain/articles';

const HelpArticleScreen = () => {
  const { t } = useTranslation();
  const { section, article: id } = useLocalSearchParams<{
    section: string;
    article: string;
  }>();

  const article = articleById(section, id);

  if (!article) {
    return (
      <Screen back title={t('settings.faq')}>
        <EmptyState icon="Info" title={t('faq.empty')} />
      </Screen>
    );
  }

  return (
    <Screen scroll back title={t(article.title)}>
      <SlideIn>
        <ArticleBody source={t(article.body)} />
      </SlideIn>
    </Screen>
  );
};

export default HelpArticleScreen;
