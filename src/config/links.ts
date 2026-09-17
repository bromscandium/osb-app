export const SCHEME = __DEV__ ? 'osb.dev' : 'osb';

export const quickAddLink = (pass: string): string =>
  `${SCHEME}://quick-add?from=${pass}`;
