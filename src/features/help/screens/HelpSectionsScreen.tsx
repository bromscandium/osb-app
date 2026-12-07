import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { SearchBar } from '@/components/choice/SearchBar';
import { Screen } from '@/components/layout/Screen';
import { EmptyState } from '@/components/states/EmptyState';
import { LoadingState } from '@/components/states/LoadingState';
import { useSettled } from '@/hooks/useSettled';
import { Text } from '@/components/ui/Text';
import { ArticleList } from '@/features/help/components/ArticleList';
import { colorForName } from '@/features/appearance/domain/entity-colors';
import { helpSectionsFor } from '@/features/help/domain/articles';
import { matchingSections } from '@/features/help/domain/search';
import { readsOtherApps } from '@/lib/platform';

const HelpSectionsScreen = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const [query, setQuery] = useState('');
  const settled = useSettled();

  const sections = useMemo(
    () =>
      matchingSections(helpSectionsFor(readsOtherApps), query, (key) => t(key)),
    [query, t],
  );

  return (
    <Screen
      scroll
      back
      title={t('settings.faq')}
      headerBelow={
        <SearchBar
          inline
          value={query}
          placeholder={t('common.search')}
          clearLabel={t('common.close')}
          onChange={setQuery}
        />
      }
    >
      {!settled ? (
        <LoadingState />
      ) : sections.length === 0 ? (
        <EmptyState icon="BookOpen" title={t('common.noResults')} />
      ) : (
        <View className="gap-5">
          {sections.map((section) => (
            <View key={section.id} className="gap-2">
              <Text variant="label" tone="muted" className="uppercase">
                {t(section.title)}
              </Text>

              <ArticleList
                articles={section.articles}
                tint={colorForName(section.id)}
                onOpen={(article) =>
                  router.push(`/faq/${section.id}/${article.id}`)
                }
              />
            </View>
          ))}
        </View>
      )}
    </Screen>
  );
};

export default HelpSectionsScreen;
