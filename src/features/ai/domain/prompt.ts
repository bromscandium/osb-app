import { answerPrompt, answerSystem, type LedgerDigest } from './answer';
import {
  AUTO_RULE,
  sendsDigest,
  sendsLedgerNames,
  type ChatMode,
} from './chat';
import { entrySystem, type EntryContext } from './entry';
import { historyText, type Said } from './history';
import { toolRules } from './tools';

export interface AskingFor {
  mode: ChatMode;
  context: EntryContext;
  digest: LedgerDigest;
  question: string;
  history?: readonly Said[];
}

export const systemFor = (asking: AskingFor): string => {
  const parts: string[] = [];

  if (sendsLedgerNames(asking.mode)) parts.push(entrySystem(asking.context));
  if (sendsDigest(asking.mode)) {
    parts.push(answerSystem(asking.context.language));
    parts.push(toolRules());
  }
  if (asking.mode === 'auto') parts.push(AUTO_RULE);

  return parts.join('\n\n');
};

export const userFor = (asking: AskingFor): string => {
  const earlier = historyText(asking.history ?? []);
  const asked = sendsDigest(asking.mode)
    ? answerPrompt(asking.digest, asking.question)
    : asking.question;

  return earlier ? [earlier, '', asked].join('\n') : asked;
};
