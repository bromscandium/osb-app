import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { SearchBar } from '@/components/choice/SearchBar';
import { Flag } from '@/components/flags/Flag';
import { ScreenList } from '@/components/layout/ScreenList';
import { DrawerScreen } from '@/components/layout/DrawerScreen';
import { SelectRow } from '@/components/rows/SelectRow';
import { LoadingState } from '@/components/states/LoadingState';
import { EmptyState } from '@/components/states/EmptyState';
import { Text } from '@/components/ui/Text';
import { useSettled } from '@/hooks/useSettled';
import { languageLabel, supportedLanguages } from '@/lib/i18n';
import { useFormattingStore } from '@/store/formatting';
import { swapLanguage } from '@/store/language-swap';

const LanguageScreen = () => {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const settled = useSettled();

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
      .sort((a, b) => {
        if (a.code === language) return -1;
        if (b.code === language) return 1;

        return a.label.localeCompare(b.label);
      });
  }, [query, language]);

  return (
    <DrawerScreen
      padded={false}
      title={t('settings.language')}
      headerBelow={
        <Text variant="caption">{t('settings.translationNotice')}</Text>
      }
    >
      {!settled ? (
        <LoadingState />
      ) : options.length === 0 ? (
        <EmptyState icon="Globe" title={t('common.noResults')} />
      ) : (
        <ScreenList
          data={options}
          keyExtractor={(item) => item.code}
          renderItem={({ item }) => (
            <SelectRow
              name={item.label}
              leading={<Flag language={item.code} />}
              selected={item.code === language}
              onPress={() => void swapLanguage(() => setLanguage(item.code))}
            />
          )}
        />
      )}

      <SearchBar
        value={query}
        placeholder={t('common.search')}
        clearLabel={t('common.close')}
        onChange={setQuery}
      />
    </DrawerScreen>
  );
};

export default LanguageScreen;
