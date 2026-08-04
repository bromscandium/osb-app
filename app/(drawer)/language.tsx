import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { CustomOptionList } from '@/components/customs/CustomOptionList';
import { DrawerScreen } from '@/components/layout/drawer-screen';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { languageLabel, supportedLanguages } from '@/lib/i18n';
import { LAYOUT } from '@/lib/spacing';

const LanguageScreen = () => {
  const { t, i18n } = useTranslation();
  const [query, setQuery] = useState('');

  const options = useMemo(() => {
    const needle = query.trim().toLowerCase();

    return supportedLanguages
      .map((language) => ({
        value: language,
        label: languageLabel(language),
        hint: language.toUpperCase(),
      }))
      .filter((option) =>
        needle ? option.label.toLowerCase().includes(needle) : true,
      )
      .sort((a, b) => a.label.localeCompare(b.label));
  }, [query]);

  return (
    <DrawerScreen
      scroll
      className={LAYOUT.screen}
      title={t('settings.language')}
    >
      <View className="gap-4">
        <Input
          value={query}
          onChangeText={setQuery}
          placeholder={t('common.search')}
          autoCorrect={false}
        />

        {options.length === 0 ? (
          <Text variant="caption">{t('common.noResults')}</Text>
        ) : (
          <Card>
            <CustomOptionList
              selected={i18n.language}
              onSelect={(value) => void i18n.changeLanguage(value)}
              options={options}
            />
          </Card>
        )}
      </View>
    </DrawerScreen>
  );
};

export default LanguageScreen;
