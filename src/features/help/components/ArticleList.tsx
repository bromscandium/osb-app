import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { Icon } from '@/components/icons/Icon';
import { Text } from '@/components/ui/Text';
import type { HelpArticle } from '@/features/help/domain/articles';
import { colorForName } from '@/features/appearance/domain/entity-colors';
import { useTheme } from '@/lib/theme';

const TILE = 32;

interface Props {
  articles: readonly HelpArticle[];
  onOpen: (article: HelpArticle) => void;
}

export const ArticleList = ({ articles, onOpen }: Props) => {
  const { t } = useTranslation();
  const theme = useTheme();

  return (
    <View className="overflow-hidden rounded-2xl bg-card">
      {articles.map((article, at) => (
        <Pressable
          key={article.id}
          accessibilityRole="button"
          accessibilityLabel={t(article.title)}
          onPress={() => onOpen(article)}
          className="flex-row items-center gap-3 px-3 py-3 active:opacity-70"
        >
          <View
            className="items-center justify-center rounded-full"
            style={{
              width: TILE,
              height: TILE,
              backgroundColor: `${colorForName(article.id)}D0`,
            }}
          >
            <Icon
              name={article.icon}
              size={16}
              color="#FFFFFFE6"
              strokeWidth={2}
            />
          </View>

          <Text className="flex-1" numberOfLines={2}>
            {t(article.title)}
          </Text>

          <Icon
            name="ChevronRight"
            size={18}
            color={theme.mutedForeground}
            strokeWidth={1.75}
          />

          {at < articles.length - 1 ? (
            <View
              className="absolute bottom-0 right-0 h-px bg-border"
              style={{ left: TILE + 24 }}
            />
          ) : null}
        </Pressable>
      ))}
    </View>
  );
};
