import * as Linking from 'expo-linking';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Stack } from '@/components/layout/Stack';

import { OptionList } from '@/components/choice/OptionList';
import { DrawerScreen } from '@/components/layout/DrawerScreen';
import { Section } from '@/components/rows/Section';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Text } from '@/components/ui/Text';
import { CONTACT_EMAIL } from '@/config/project';
import { languageLabel, supportedLanguages } from '@/lib/i18n';
import { useFormattingStore } from '@/store/formatting';

const LanguageScreen = () => {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');

  const language = useFormattingStore((state) => state.language);
  const setLanguage = useFormattingStore((state) => state.setLanguage);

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
    <DrawerScreen scroll title={t('settings.language')}>
      <Stack>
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
            <OptionList
              selected={language}
              onSelect={(value) => void setLanguage(value)}
              options={options}
            />
          </Card>
        )}

        <Section hint={t('settings.translationNotice')}>
          <Button
            variant="outline"
            label={t('about.writeToAuthor')}
            onPress={() => void Linking.openURL(`mailto:${CONTACT_EMAIL}`)}
          />
        </Section>
      </Stack>
    </DrawerScreen>
  );
};

export default LanguageScreen;
