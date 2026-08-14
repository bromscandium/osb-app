export const SCHEME = 'osb';

export const FROM_WIDGET = 'widget';

export const DEEP_LINKS = {
  app: `${SCHEME}://`,
  newTransaction: `${SCHEME}://transaction/new?from=${FROM_WIDGET}`,
  assistant: `${SCHEME}://ai?from=${FROM_WIDGET}`,
} as const;
