export const SCHEME = __DEV__ ? 'osb.dev' : 'osb';

export const FROM_WIDGET = 'widget';

export const DEEP_LINKS = {
  app: `${SCHEME}://`,
  newTransaction: `${SCHEME}://quick-add?from=${FROM_WIDGET}`,
} as const;
