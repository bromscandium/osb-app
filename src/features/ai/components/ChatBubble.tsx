import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { FadeIn } from '@/components/motion/FadeIn';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Text } from '@/components/ui/Text';
import {
  CitedTransactions,
  type CitedFace,
} from '@/features/ai/components/CitedTransactions';
import { DraftParts } from '@/features/ai/components/DraftParts';
import { ProposalCard } from '@/features/ai/components/ProposalCard';
import type {
  AnsweredMessage,
  ChatMessage,
  PermissionMessage,
} from '@/features/ai/domain/chat';
import { clockOf } from '@/features/ai/domain/clock';
import type { Proposal } from '@/features/ai/domain/proposal';
import { missingIn, type EntryReply } from '@/features/ai/domain/entry';
import {
  draftFaceOf,
  editParamsOf,
  partFaceOf,
  type PanelAccount,
  type PanelCategory,
} from '@/features/ai/domain/panel';
import { TransactionCard } from '@/features/transactions/components/TransactionCard';

const REPLY_DELAY = 120;

const BUBBLE_TONES: Partial<Record<string, string>> = {
  you: 'border-primary/40 bg-secondary',
  trouble: 'border-destructive/40 bg-destructive/10',
};

const bubbleTone = (from: string): string | undefined => BUBBLE_TONES[from];

interface Lookups {
  categories: readonly PanelCategory[];
  accounts: readonly PanelAccount[];
  rateTo: (from: string, to: string) => number;
}

interface Props extends Lookups {
  message: ChatMessage;
  facesFor: (ids: readonly string[]) => CitedFace[];
  onAllowOnce: (message: PermissionMessage) => void;
  onAlwaysAuto: (message: PermissionMessage) => void;
  onKeep: (draft: EntryReply, messageId: string) => void;
  onApply: (proposal: Proposal, messageId: string) => void;
  onCancel: (proposal: Proposal, messageId: string) => void;
}

const PermissionActions = ({
  message,
  onAllowOnce,
  onAlwaysAuto,
}: {
  message: PermissionMessage;
  onAllowOnce: Props['onAllowOnce'];
  onAlwaysAuto: Props['onAlwaysAuto'];
}) => {
  const { t } = useTranslation();

  return (
    <View className="flex-row gap-2 pt-3">
      <View className="flex-1">
        <Button
          variant="outline"
          label={t('ai.allowOnce')}
          onPress={() => onAllowOnce(message)}
        />
      </View>

      <View className="flex-1">
        <Button
          label={t('ai.alwaysAuto')}
          onPress={() => onAlwaysAuto(message)}
        />
      </View>
    </View>
  );
};

const DraftBlock = ({
  draft,
  message,
  categories,
  accounts,
  rateTo,
  onKeep,
}: Lookups & {
  draft: EntryReply;
  message: AnsweredMessage;
  onKeep: Props['onKeep'];
}) => {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const missing = missingIn(draft);

  return (
    <View className="gap-3 pt-3">
      <TransactionCard
        locale={i18n.language}
        face={draftFaceOf(draft, categories, accounts, t('transactions.view'))}
      />

      {(draft.parts ?? []).length > 1 ? (
        <DraftParts
          parts={draft.parts}
          faces={draft.parts.map((part) =>
            partFaceOf(part, draft.currency, { categories, accounts, rateTo }),
          )}
          total={draft.amount}
          currency={draft.currency}
          locale={i18n.language}
        />
      ) : null}

      <View className="flex-row items-center justify-end gap-2 pt-2">
        <Text variant="caption">{draft.occurredAt.slice(0, 10)}</Text>
      </View>

      {missing.length > 0 ? (
        <Text variant="caption" tone="destructive">
          {t('ai.missing', {
            fields: missing.map((key) => t(key)).join(', '),
          })}
        </Text>
      ) : null}

      {message.saved ? null : (
        <View className="flex-row gap-2">
          <View className="flex-1">
            <Button
              variant="outline"
              label={t('common.edit')}
              onPress={() =>
                router.push({
                  pathname: '/transaction/new',
                  params: editParamsOf(draft),
                })
              }
            />
          </View>

          <View className="flex-1">
            <Button
              label={t('common.save')}
              onPress={() => onKeep(draft, message.id)}
            />
          </View>
        </View>
      )}
    </View>
  );
};

const SavedActions = ({ savedId }: { savedId: string | undefined }) => {
  const { t } = useTranslation();
  const router = useRouter();

  return (
    <View className="gap-2 pt-3">
      {savedId ? (
        <Button
          variant="outline"
          label={t('transactions.view')}
          onPress={() => router.push(`/transaction/${savedId}`)}
        />
      ) : null}
    </View>
  );
};

const AssistantExtras = ({
  message,
  facesFor,
  onKeep,
  onApply,
  onCancel,
  ...lookups
}: Lookups & {
  message: AnsweredMessage;
  facesFor: Props['facesFor'];
  onKeep: Props['onKeep'];
  onApply: Props['onApply'];
  onCancel: Props['onCancel'];
}) => {
  const { i18n } = useTranslation();
  const router = useRouter();

  return (
    <>
      {message.cited ? (
        <CitedTransactions
          faces={facesFor(message.cited)}
          locale={i18n.language}
          onOpen={(id) => router.push(`/transaction/${id}`)}
        />
      ) : null}

      {message.draft ? (
        <DraftBlock
          {...lookups}
          draft={message.draft}
          message={message}
          onKeep={onKeep}
        />
      ) : null}

      {(message.proposals ?? []).map((proposal) => (
        <ProposalCard
          key={proposal.id}
          proposal={proposal}
          onApply={(held) => onApply(held, message.id)}
          onCancel={(held) => onCancel(held, message.id)}
        />
      ))}

      {message.saved ? <SavedActions savedId={message.savedId} /> : null}
    </>
  );
};

const BubbleFooter = ({ message }: { message: ChatMessage }) => {
  const { t, i18n } = useTranslation();

  return (
    <View className="flex-row items-center gap-2 pt-2">
      {message.at ? (
        <Text variant="caption" className="flex-1">
          {clockOf(message.at, i18n.language)}
        </Text>
      ) : (
        <View className="flex-1" />
      )}

      {message.from === 'you' && message.allowed ? (
        <Text variant="caption" tone="primary">
          {t('ai.allowed')}
        </Text>
      ) : null}
    </View>
  );
};

export const ChatBubble = ({
  message,
  facesFor,
  onAllowOnce,
  onAlwaysAuto,
  onKeep,
  onApply,
  onCancel,
  ...lookups
}: Props) => {
  const drafted = message.from === 'assistant' && Boolean(message.draft);

  return (
    <FadeIn
      delay={message.from === 'assistant' ? REPLY_DELAY : 0}
      style={{
        alignSelf: 'flex-start',
        maxWidth: drafted ? '100%' : '92%',
        width: drafted ? '100%' : undefined,
        minWidth: '45%',
        marginBottom: 8,
      }}
    >
      <View>
        <Card className={bubbleTone(message.from)}>
          {drafted ? null : (
            <Text
              selectable
              tone={message.from === 'trouble' ? 'destructive' : undefined}
            >
              {message.text}
            </Text>
          )}

          {message.from === 'permission' ? (
            <PermissionActions
              message={message}
              onAllowOnce={onAllowOnce}
              onAlwaysAuto={onAlwaysAuto}
            />
          ) : null}

          {message.from === 'assistant' ? (
            <AssistantExtras
              {...lookups}
              message={message}
              facesFor={facesFor}
              onKeep={onKeep}
              onApply={onApply}
              onCancel={onCancel}
            />
          ) : null}

          <BubbleFooter message={message} />
        </Card>
      </View>
    </FadeIn>
  );
};
