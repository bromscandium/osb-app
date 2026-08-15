import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, View } from 'react-native';

import { Icon } from '@/components/icons/Icon';
import { Screen } from '@/components/layout/Screen';
import { Text } from '@/components/ui/Text';
import { LAYOUT } from '@/config/spacing';
import { ArticleBody } from '@/features/help/components/ArticleBody';
import { HelpCard } from '@/features/help/components/HelpCard';
import {
  articleById,
  HELP_SECTIONS,
  sectionById,
  type HelpArticle,
} from '@/features/help/domain/articles';
import { useTheme } from '@/lib/theme';

interface Standing {
  sectionId: string;
  articleId: string | null;
}

const ArticleRow = ({
  article,
  onPress,
}: {
  article: HelpArticle;
  onPress: () => void;
}) => {
  const theme = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className="flex-row items-start gap-3 py-3 active:opacity-70"
    >
      <Icon name={article.icon} size={20} color={theme.mutedForeground} />

      <View className="flex-1">
        <Text variant="label">{article.title}</Text>
        <Text variant="caption">{article.summary}</Text>
      </View>
    </Pressable>
  );
};

const HelpScreen = () => {
  const { t } = useTranslation();
  const theme = useTheme();
  const { section: wanted } = useLocalSearchParams<{ section?: string }>();
  const [standing, setStanding] = useState<Standing | null>(
    wanted ? { sectionId: wanted, articleId: null } : null,
  );

  const section = standing ? sectionById(standing.sectionId) : null;
  const article =
    standing?.articleId && standing
      ? articleById(standing.sectionId, standing.articleId)
      : null;

  const title = article
    ? article.title
    : section
      ? t(section.title)
      : t('settings.faq');

  return (
    <Screen
      back={standing === null}
      title={title}
      padded={false}
      leading={
        standing ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('common.back')}
            onPress={() =>
              setStanding(
                standing.articleId
                  ? { sectionId: standing.sectionId, articleId: null }
                  : null,
              )
            }
            className="h-11 w-11 items-center justify-center rounded-lg active:opacity-70"
          >
            <Icon name="ChevronLeft" size={24} color={theme.foreground} />
          </Pressable>
        ) : undefined
      }
    >
      <ScrollView className="flex-1" contentContainerClassName={LAYOUT.screen}>
        {article ? (
          <ArticleBody source={article.body} />
        ) : section ? (
          <View>
            {section.articles.map((entry) => (
              <ArticleRow
                key={entry.id}
                article={entry}
                onPress={() =>
                  setStanding({ sectionId: section.id, articleId: entry.id })
                }
              />
            ))}
          </View>
        ) : (
          <View className="flex-row flex-wrap gap-3">
            {HELP_SECTIONS.map((entry) => (
              <View key={entry.id} className="w-[47%]">
                <HelpCard
                  section={entry}
                  onPress={() =>
                    setStanding({ sectionId: entry.id, articleId: null })
                  }
                />
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </Screen>
  );
};

export default HelpScreen;
