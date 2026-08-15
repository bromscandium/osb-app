const SCHEME = 'file://';

export const pathFromUri = (uri: string): string => {
  const withoutScheme = uri.startsWith(SCHEME) ? uri.slice(SCHEME.length) : uri;

  const trimmed = withoutScheme.replace(/\/+$/, '');

  return decodeURIComponent(trimmed);
};
