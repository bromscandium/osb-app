import { useLocalSearchParams, usePathname, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { Icon } from '@/components/icons/Icon';
import { Screen } from '@/components/layout/Screen';
import { EmptyState } from '@/components/states/EmptyState';
import { Text } from '@/components/ui/Text';
import { helpSectionsFor, sectionById } from '@/features/help/domain/articles';
import { articleLink, inTopicBranch } from '@/features/help/domain/entry';
import { colorForName } from '@/features/appearance/domain/entity-colors';
import { readsOtherApps } from '@/lib/platform';
import { useTheme } from '@/lib/theme';

const HelpArticlesScreen = () => {
  const { t } = useTranslation();
  const theme = useTheme();
  const router = useRouter();
  const { section: id } = useLocalSearchParams<{ section: string }>();
  const topic = inTopicBranch(usePathname());

  const section = sectionById(id, helpSectionsFor(readsOtherApps));

  if (!section) {
    return (
      <Screen back title={t('settings.faq')}>
        <EmptyState icon="Info" title={t('faq.empty')} />
      </Screen>
    );
  }

  return (
    <Screen scroll back title={t(section.title)}>
      <View>
        {section.articles.map((article) => (
          <Pressable
            key={article.id}
            accessibilityRole="button"
            onPress={() =>
              router.push(articleLink(topic, section.id, article.id))
            }
            className="flex-row items-start gap-3 py-3 active:opacity-70"
          >
            <Icon
              name={article.icon}
              size={20}
              color={colorForName(section.id)}
            />

            <View className="flex-1">
              <Text variant="label">{t(article.title)}</Text>
              <Text variant="caption">{t(article.summary)}</Text>
            </View>

            <Icon name="ChevronRight" size={18} color={theme.mutedForeground} />
          </Pressable>
        ))}
      </View>
    </Screen>
  );
};

export default HelpArticlesScreen;
