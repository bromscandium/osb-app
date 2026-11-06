import { logger } from '@/lib/log';

export type BackSource = 'hardware' | 'gesture' | 'header';

export type KeyboardAtBack = 'open' | 'justClosed' | 'closed';

export type BackOutcome =
  'keyboard' | 'sheet' | 'handled' | 'page' | 'app' | 'ignored';

export const keyboardAtBack = (
  open: boolean,
  justClosed: boolean,
): KeyboardAtBack => {
  if (justClosed) return 'justClosed';

  return open ? 'open' : 'closed';
};

export const keyboardOutcome = (
  keyboard: KeyboardAtBack,
): BackOutcome | null => {
  if (keyboard === 'justClosed') return 'ignored';

  return keyboard === 'open' ? 'keyboard' : null;
};

export const stackOutcome = (
  handled: boolean,
  depth: number,
): BackOutcome | null => {
  if (!handled) return null;

  return depth > 0 ? 'sheet' : 'handled';
};

export const navigatorOutcome = (canLeavePage: boolean): BackOutcome =>
  canLeavePage ? 'page' : 'app';

const log = logger('ui');

export const logBack = (
  source: BackSource,
  keyboard: KeyboardAtBack,
  outcome: BackOutcome,
): void => {
  log.info('ui.back', { source, keyboard, outcome });
};
