import type { IconName } from '@/components/icons/names';
import type { TranslationKey } from '@/lib/i18n/keys';
import { dayOf } from '@/lib/time';

import type { EntryReply } from './entry';
import type { Proposal } from './proposal';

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

export const sendsDigest = (mode: ChatMode): boolean => mode !== 'write';

export const sendsLedgerNames = (mode: ChatMode): boolean => mode !== 'read';

export interface SaidMessage {
  id: string;
  at?: string;
  allowed?: boolean;
  from: 'you';
  text: string;
}

export interface PermissionMessage {
  id: string;
  at?: string;
  from: 'permission';
  text: string;
  request: string;
}

export interface TroubleMessage {
  id: string;
  at?: string;
  from: 'trouble';
  text: string;
}

export interface AnsweredMessage {
  id: string;
  at?: string;
  saved?: boolean;
  savedId?: string;
  from: 'assistant';
  text: string;
  draft: EntryReply | null;
  cited?: readonly string[];
  proposals?: readonly Proposal[];
}

export type ChatMessage =
  SaidMessage | AnsweredMessage | TroubleMessage | PermissionMessage;

export const draftSummary = (draft: EntryReply): string =>
  `${draft.type === 'income' ? '+' : draft.type === 'transfer' ? '→' : '−'}${draft.amount} ${draft.currency}`;

export const AUTO_RULE = [
  'The person may be telling you about money they spent or received, or',
  'asking a question about their own spending.',
  'If it is a transaction, answer with the JSON object and nothing else.',
  'If it is a question, answer it in prose from the summary.',
].join(' ');

export const dayStarts = (
  messages: readonly ChatMessage[],
): ReadonlyMap<string, string> => {
  const starts = new Map<string, string>();
  let last: string | null = null;

  for (const message of messages) {
    if (!message.at) continue;

    const day = dayOf(message.at);
    if (day !== last) starts.set(message.id, day);
    last = day;
  }

  return starts;
};
