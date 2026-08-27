import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { Icon } from '@/components/icons/Icon';
import { SlideIn } from '@/components/motion/SlideIn';
import { Screen } from '@/components/layout/Screen';
import { EmptyState } from '@/components/states/EmptyState';
import { Text } from '@/components/ui/Text';
import { sectionById } from '@/features/help/domain/articles';
import { faqReturn } from '@/features/help/domain/entry';
import { useTheme } from '@/lib/theme';

const HelpArticlesScreen = () => {
  const { t } = useTranslation();
  const theme = useTheme();
  const router = useRouter();
  const { section: id, from } = useLocalSearchParams<{
    section: string;
    from?: string;
  }>();

  const back = faqReturn(from);
  const goBack = back === null ? undefined : () => router.replace(back as Href);

  const section = sectionById(id);

  if (!section) {
    return (
      <Screen back title={t('settings.faq')}>
        <EmptyState icon="Info" title={t('faq.empty')} />
      </Screen>
    );
  }

  return (
    <Screen scroll back onBack={goBack} title={t(section.title)}>
      <SlideIn>
        <View>
          {section.articles.map((article) => (
            <Pressable
              key={article.id}
              accessibilityRole="button"
              onPress={() => router.push(`/faq/${section.id}/${article.id}`)}
              className="flex-row items-start gap-3 py-3 active:opacity-70"
            >
              <Icon
                name={article.icon}
                size={20}
                color={theme.mutedForeground}
              />

              <View className="flex-1">
                <Text variant="label">{t(article.title)}</Text>
                <Text variant="caption">{t(article.summary)}</Text>
              </View>

              <Icon
                name="ChevronRight"
                size={18}
                color={theme.mutedForeground}
              />
            </Pressable>
          ))}
        </View>
      </SlideIn>
    </Screen>
  );
};

export default HelpArticlesScreen;
