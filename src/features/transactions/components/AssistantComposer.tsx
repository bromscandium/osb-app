import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Press } from '@/components/ui/Press';
import { Loader } from '@/components/feedback/Loader';
import { Icon } from '@/components/icons/Icon';
import { useToast } from '@/components/overlays/Toast';
import { Input } from '@/components/ui/Input';
import { MicButton } from '@/features/ai/components/MicButton';
import { readReady } from '@/features/ai/domain/choice';
import {
  entrySystem,
  readEntryReply,
  type EntryContext,
  type EntryReply,
} from '@/features/ai/domain/entry';
import { useDictation } from '@/features/ai/hooks/useDictation';
import { fillGaps } from '@/features/ai/domain/fill-gaps';
import { useTransactionPrefs } from '@/store/transaction-prefs';
import { cn } from '@/lib/cn';
import { useTheme } from '@/lib/theme';
import { useSquare } from '@/hooks/useSquare';

const TROUBLE_LABELS = {
  refused: 'ai.micRefused',
  failed: 'ai.micFailed',
  nothing: 'ai.micNothing',
  noVendor: 'ai.needsKey',
} as const;

const MAX_TOKENS = 400;

interface Props {
  context: EntryContext;
  past: readonly { accountId: string | null; categoryId: string | null }[];
  listensFirst: boolean;
  onFilled: (draft: EntryReply) => void;
  onFocus?: () => void;
}

export const AssistantComposer = ({
  context,
  onFocus,
  past,
  listensFirst,
  onFilled,
}: Props) => {
  const { t } = useTranslation();
  const toast = useToast();
  const theme = useTheme();
  const square = useSquare();

  const [said, setSaid] = useState('');
  const [busy, setBusy] = useState(false);
  const prefs = useTransactionPrefs();

  const dictation = useDictation({
    onHeard: setSaid,
    onTrouble: (trouble) =>
      toast(
        t(TROUBLE_LABELS[trouble]),
        trouble === 'nothing' ? 'info' : 'error',
      ),
  });

  useEffect(() => {
    if (listensFirst) void dictation.start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listensFirst]);

  const ask = async () => {
    const question = said.trim();
    if (question.length === 0) return;

    setBusy(true);

    try {
      const state = await readReady();

      if (state.kind !== 'ready') {
        toast(t('ai.needsKey'), 'error');
        return;
      }

      const answer = await state.choice.vendor.ask(
        state.key,
        state.choice.model,
        {
          system: entrySystem(context),
          user: question,
          maxTokens: MAX_TOKENS,
        },
      );

      const found = answer.ok ? readEntryReply(answer.value, context) : null;

      const draft = found
        ? fillGaps(found, past[0] ?? null, {
            account: prefs.fromLast && prefs.fillsAccount,
            category: prefs.fromLast && prefs.fillsCategory,
          })
        : null;

      if (!draft) {
        toast(t('ai.noAnswer'), 'error');
        return;
      }

      setSaid('');
      onFilled(draft);
    } finally {
      setBusy(false);
    }
  };

  const empty = said.trim().length === 0;

  return (
    <View className="flex-row items-end gap-2">
      <View className="flex-1">
        <Input
          value={said}
          multiline
          style={{ textAlignVertical: 'center' }}
          placeholder={t('ai.ask')}
          onChangeText={setSaid}
          onFocus={onFocus}
        />
      </View>

      <MicButton
        label={t(dictation.listening ? 'ai.listening' : 'ai.dictate')}
        listening={dictation.listening}
        hearing={dictation.hearing}
        shown={empty}
        onPress={() => {
          if (dictation.listening) {
            void dictation.stop();
            return;
          }

          void dictation.start();
        }}
      />

      <Press
        accessibilityRole="button"
        accessibilityLabel={t('ai.send')}
        disabled={busy || empty}
        onPress={() => void ask()}
        style={square(52)}
        className={cn(
          'items-center justify-center rounded-lg active:opacity-70',
          busy || empty ? 'bg-muted' : 'bg-primary',
        )}
      >
        {busy ? (
          <Loader size={20} />
        ) : (
          <Icon
            name="SendHorizontal"
            size={20}
            color={empty ? theme.mutedForeground : theme.background}
          />
        )}
      </Press>
    </View>
  );
};
