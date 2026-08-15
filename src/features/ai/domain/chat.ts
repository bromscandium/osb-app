import type { IconName } from '@/components/icons/names';
import type { TranslationKey } from '@/lib/i18n/keys';
import type { EntryReply } from './entry';

export const chatModes = ['auto', 'read', 'write'] as const;
export type ChatMode = (typeof chatModes)[number];

export const MODE_LABELS: Record<ChatMode, TranslationKey> = {
  auto: 'ai.modeAuto',
  read: 'ai.modeRead',
  write: 'ai.modeWrite',
};

export const MODE_ICONS: Record<ChatMode, IconName> = {
  auto: 'Sparkles',
  read: 'BookOpen',
  write: 'Pencil',
};

export const MODE_HINTS: Record<ChatMode, TranslationKey> = {
  auto: 'ai.modeAutoHint',
  read: 'ai.modeReadHint',
  write: 'ai.modeWriteHint',
};

export const sendsDigest = (mode: ChatMode): boolean => mode !== 'write';

export const sendsLedgerNames = (mode: ChatMode): boolean => mode !== 'read';

export interface SaidMessage {
  id: string;
  from: 'you';
  text: string;
}

export interface AnsweredMessage {
  id: string;
  from: 'assistant';
  text: string;
  draft: EntryReply | null;
  cited?: readonly string[];
}

export type ChatMessage = SaidMessage | AnsweredMessage;

export const draftSummary = (draft: EntryReply): string =>
  `${draft.type === 'income' ? '+' : '−'}${draft.amount} ${draft.currency}`;

export const AUTO_RULE = [
  'The person may be telling you about money they spent or received, or',
  'asking a question about their own spending.',
  'If it is a transaction, answer with the JSON object and nothing else.',
  'If it is a question, answer it in prose from the summary and never in JSON.',
].join(' ');

export const STALE_AFTER_MS = 86_400_000;

export const isStale = (lastAt: string | null, now: Date): boolean =>
  lastAt !== null && now.getTime() - Date.parse(lastAt) > STALE_AFTER_MS;
