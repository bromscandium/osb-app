import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Field } from '@/components/fields/Field';
import { useToast } from '@/components/overlays/Toast';
import { Section } from '@/components/rows/Section';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { readReady } from '@/features/ai/domain/choice';
import {
  entrySystem,
  readEntryReply,
  type EntryReply,
} from '@/features/ai/domain/entry';
import { FAILURE_LABELS } from '@/features/banks/domain/sync';
import { accountListQuery } from '@/lib/db/repositories/accounts';
import { categoryListQuery } from '@/lib/db/repositories/categories';
import { useFormattingStore } from '@/store/formatting';

const MAX_TOKENS = 400;

export const EntryPanel = () => {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const toast = useToast();
  const baseCurrency = useFormattingStore((state) => state.baseCurrency);

  const { data: accounts } = useLiveQuery(accountListQuery);
  const { data: categories } = useLiveQuery(categoryListQuery);

  const [said, setSaid] = useState('');
  const [busy, setBusy] = useState(false);
  const [reply, setReply] = useState<EntryReply | null>(null);

  const ask = async () => {
    setBusy(true);
    setReply(null);

    const state = await readReady();

    if (state.kind !== 'ready') {
      setBusy(false);
      toast(
        t(state.kind === 'noVendor' ? 'ai.noVendor' : 'ai.needsKey'),
        'error',
      );
      return;
    }

    const context = {
      today: new Date().toISOString(),
      baseCurrency,
      language: i18n.language,
      categories: (categories ?? [])
        .filter((row) => row.kind === 'expense' || row.kind === 'income')
        .map((row) => ({ id: row.id, name: row.name })),
      accounts: (accounts ?? [])
        .filter((row) => !row.archived)
        .map((row) => ({ id: row.id, name: `${row.name} (${row.currency})` })),
    };

    const answer = await state.choice.vendor.ask(
      state.key,
      state.choice.model,
      { system: entrySystem(context), user: said, maxTokens: MAX_TOKENS },
    );

    setBusy(false);

    if (!answer.ok) {
      toast(t(FAILURE_LABELS[answer.error.kind]), 'error');
      return;
    }

    const read = readEntryReply(answer.value, context);

    if (!read) {
      toast(t('ai.unreadable'), 'error');
      return;
    }

    setReply(read);
  };

  const named = (
    id: string | null,
    rows: readonly { id: string; name: string }[],
  ) => rows.find((row) => row.id === id)?.name ?? null;

  return (
    <Section title={t('ai.entryTitle')} hint={t('ai.entryHint')}>
      <Field
        label={t('ai.entryLabel')}
        value={said}
        multiline
        placeholder={t('ai.entryPlaceholder')}
        onChangeText={setSaid}
      />

      <Button
        label={busy ? t('ai.thinking') : t('ai.read')}
        disabled={busy || said.trim().length === 0}
        onPress={() => void ask()}
      />

      {reply ? (
        <View className="gap-2 pt-2">
          <Text>
            {`${reply.type === 'income' ? '+' : '−'}${reply.amount} ${reply.currency}`}
          </Text>

          <Text variant="caption">
            {[
              reply.payee,
              named(reply.categoryId, categories ?? []),
              named(reply.accountId, accounts ?? []),
            ]
              .filter(Boolean)
              .join(' · ')}
          </Text>

          <Text variant="caption">{t('ai.checkIt')}</Text>

          <Button
            variant="outline"
            label={t('transactions.new')}
            onPress={() =>
              router.push({
                pathname: '/transaction/new',
                params: {
                  type: reply.type,
                  amount: String(reply.amount),
                  currency: reply.currency,
                  payee: reply.payee ?? '',
                  note: reply.note ?? '',
                  occurredAt: reply.occurredAt,
                },
              })
            }
          />
        </View>
      ) : null}
    </Section>
  );
};
