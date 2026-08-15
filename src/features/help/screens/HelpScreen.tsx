import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, View } from 'react-native';

import { SearchBar } from '@/components/choice/SearchBar';
import { Icon } from '@/components/icons/Icon';
import { BottomBar } from '@/components/layout/BottomBar';
import { Screen } from '@/components/layout/Screen';
import { Card } from '@/components/ui/Card';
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
import { search, type Searchable } from '@/features/help/domain/search';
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
  const [asked, setAsked] = useState('');
  const [standing, setStanding] = useState<Standing | null>(null);

  const everything = useMemo<Searchable[]>(
    () =>
      HELP_SECTIONS.flatMap((section) =>
        section.articles.map((article) => ({
          sectionId: section.id,
          articleId: article.id,
          title: article.title,
          summary: article.summary,
          body: article.body,
        })),
      ),
    [t],
  );

  const found = useMemo(() => search(everything, asked), [everything, asked]);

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

  const searching = asked.trim().length > 0;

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
      <BottomBar
        bar={
          <SearchBar
            value={asked}
            onChange={setAsked}
            placeholder={t('faq.search')}
            clearLabel={t('transactions.reset')}
          />
        }
      >
        <ScrollView
          className="flex-1"
          contentContainerClassName={LAYOUT.screen}
        >
          {searching ? (
            <View className="flex-row gap-3">
              <View className="w-28 gap-2">
                {HELP_SECTIONS.map((entry) => (
                  <HelpCard
                    key={entry.id}
                    section={entry}
                    onPress={() =>
                      setStanding({ sectionId: entry.id, articleId: null })
                    }
                  />
                ))}
              </View>

              <View className="flex-1 gap-2">
                {found.length === 0 ? (
                  <Text variant="caption">{t('faq.nothingFound')}</Text>
                ) : (
                  found.map((hit) => (
                    <Card key={`${hit.sectionId}-${hit.articleId}`}>
                      <Text variant="label">{hit.title}</Text>

                      <ScrollView className="max-h-40 pt-1" nestedScrollEnabled>
                        <ArticleBody source={hit.body} marking={asked} />
                      </ScrollView>
                    </Card>
                  ))
                )}
              </View>
            </View>
          ) : article ? (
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
      </BottomBar>
    </Screen>
  );
};

export default HelpScreen;
