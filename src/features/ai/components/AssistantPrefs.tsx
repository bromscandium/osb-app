import { useTranslation } from 'react-i18next';

import { Section } from '@/components/rows/Section';
import { ToggleRow } from '@/components/rows/ToggleRow';
import { useTransactionPrefs } from '@/store/transaction-prefs';

export const AssistantPrefs = () => {
  const { t } = useTranslation();
  const prefs = useTransactionPrefs();
  const change = useTransactionPrefs((state) => state.set);

  return (
    <Section>
      <ToggleRow
        label={t('transactions.assistantButton')}
        value={prefs.assistantButton}
        onValueChange={(value) => void change('assistantButton', value)}
      />

      {prefs.assistantButton ? (
        <ToggleRow
          label={t('transactions.assistantVoiceFirst')}
          value={prefs.assistantVoiceFirst}
          onValueChange={(value) => void change('assistantVoiceFirst', value)}
        />
      ) : null}

      <ToggleRow
        label={t('transactions.assistantAutoSave')}
        value={prefs.assistantAutoSave}
        onValueChange={(value) => void change('assistantAutoSave', value)}
      />

      <ToggleRow
        label={t('transactions.assistantDigest')}
        value={prefs.assistantDigest}
        onValueChange={(value) => void change('assistantDigest', value)}
      />
    </Section>
  );
};
