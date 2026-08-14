import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Field } from '@/components/fields/Field';
import { useToast } from '@/components/overlays/Toast';
import { Section } from '@/components/rows/Section';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { answerPrompt, answerSystem } from '@/features/ai/domain/answer';
import { readReady } from '@/features/ai/domain/choice';
import { buildDigest } from '@/features/ai/domain/digest';
import { FAILURE_LABELS } from '@/features/banks/domain/sync';
import { transactionSummaryQuery } from '@/lib/db/repositories/transactions';
import { useFormattingStore } from '@/store/formatting';

const MAX_TOKENS = 600;
const DAYS = 90;
const DAY_MS = 86_400_000;

export const AskPanel = () => {
  const { t, i18n } = useTranslation();
  const toast = useToast();
  const baseCurrency = useFormattingStore((state) => state.baseCurrency);

  const { data: rows } = useLiveQuery(transactionSummaryQuery);

  const [question, setQuestion] = useState('');
  const [busy, setBusy] = useState(false);
  const [answer, setAnswer] = useState<string | null>(null);

  const ask = async () => {
    setBusy(true);
    setAnswer(null);

    const state = await readReady();

    if (state.kind !== 'ready') {
      setBusy(false);
      toast(
        t(state.kind === 'noVendor' ? 'ai.noVendor' : 'ai.needsKey'),
        'error',
      );
      return;
    }

    const now = new Date();
    const digest = buildDigest(rows ?? [], {
      from: new Date(now.getTime() - DAYS * DAY_MS).toISOString(),
      to: now.toISOString(),
      baseCurrency,
      unnamed: t('common.none'),
    });

    const said = await state.choice.vendor.ask(state.key, state.choice.model, {
      system: answerSystem(i18n.language),
      user: answerPrompt(digest, question),
      maxTokens: MAX_TOKENS,
    });

    setBusy(false);

    if (!said.ok) {
      toast(t(FAILURE_LABELS[said.error.kind]), 'error');
      return;
    }

    setAnswer(said.value.trim());
  };

  return (
    <Section title={t('ai.askTitle')} hint={t('ai.askHint')}>
      <Field
        label={t('ai.askLabel')}
        value={question}
        multiline
        placeholder={t('ai.askPlaceholder')}
        onChangeText={setQuestion}
      />

      <Button
        label={busy ? t('ai.thinking') : t('ai.ask')}
        disabled={busy || question.trim().length === 0}
        onPress={() => void ask()}
      />

      {answer ? (
        <View className="pt-2">
          <Text>{answer}</Text>
        </View>
      ) : null}

      <Text variant="caption" className="pt-2">
        {t('ai.askPrivacy', { days: DAYS })}
      </Text>
    </Section>
  );
};
