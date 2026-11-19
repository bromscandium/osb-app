import { answerSystem } from './answer';
import {
  AUTO_RULE,
  sendsDigest,
  sendsLedgerNames,
  type ChatMode,
} from './chat';
import { entrySystem, type EntryContext } from './entry';
import { writeRule } from './permission';
import { historyText, type Said } from './history';
import { toolRules } from './tools';

export interface AskingFor {
  mode: ChatMode;
  context: EntryContext;
  question: string;
  history?: readonly Said[];
  native?: boolean;
}

export const systemFor = (asking: AskingFor): string => {
  const parts: string[] = [];

  if (sendsLedgerNames(asking.mode)) parts.push(entrySystem(asking.context));
  if (sendsDigest(asking.mode)) {
    parts.push(answerSystem(asking.context));
    if (!asking.native) parts.push(toolRules(asking.mode === 'read'));
  }
  if (asking.mode === 'auto') parts.push(AUTO_RULE);
  if (asking.mode === 'read') parts.push(writeRule());

  return parts.join('\n\n');
};

export const userFor = (asking: AskingFor): string => {
  const earlier = historyText(asking.history ?? []);
  const asked = asking.question;

  return earlier ? [earlier, '', asked].join('\n') : asked;
};
