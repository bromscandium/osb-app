import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList } from 'react-native';

import { SearchBar } from '@/components/choice/SearchBar';
import { Flag } from '@/components/flags/Flag';
import { DrawerScreen } from '@/components/layout/DrawerScreen';
import { SelectRow } from '@/components/rows/SelectRow';
import { EmptyState } from '@/components/states/EmptyState';
import { Text } from '@/components/ui/Text';
import { SPACE } from '@/config/spacing';
import { useListBottomSpace } from '@/hooks/useListBottomSpace';
import { languageLabel, supportedLanguages } from '@/lib/i18n';
import { useFormattingStore } from '@/store/formatting';

const LanguageScreen = () => {
  const { t } = useTranslation();
  const bottomSpace = useListBottomSpace();
  const router = useRouter();
  const [query, setQuery] = useState('');

  const language = useFormattingStore((state) => state.language);
  const setLanguage = useFormattingStore((state) => state.setLanguage);

  const options = useMemo(() => {
    const needle = query.trim().toLowerCase();

    return supportedLanguages
      .map((code) => ({ code, label: languageLabel(code) }))
      .filter((option) =>
        needle
          ? `${option.label} ${option.code}`.toLowerCase().includes(needle)
          : true,
      )
      .sort((a, b) => a.label.localeCompare(b.label));
  }, [query]);

  return (
    <DrawerScreen
      padded={false}
      title={t('settings.language')}
      headerBelow={
        <Text variant="caption">{t('settings.translationNotice')}</Text>
      }
    >
      {options.length === 0 ? (
        <EmptyState icon="Globe" title={t('common.noResults')} />
      ) : (
        <FlatList
          data={options}
          keyExtractor={(item) => item.code}
          contentContainerStyle={{
            paddingHorizontal: SPACE.screenX,
            paddingBottom: bottomSpace,
          }}
          scrollIndicatorInsets={{ bottom: bottomSpace }}
          renderItem={({ item }) => (
            <SelectRow
              name={item.label}
              leading={<Flag language={item.code} />}
              selected={item.code === language}
              onPress={() => void setLanguage(item.code)}
            />
          )}
        />
      )}

      <SearchBar
        value={query}
        placeholder={t('common.search')}
        filterCount={0}
        filterLabel={t('settings.about')}
        filterIcon="Info"
        clearLabel={t('common.close')}
        onChange={setQuery}
        onOpenFilters={() => router.push('/about')}
      />
    </DrawerScreen>
  );
};

export default LanguageScreen;
