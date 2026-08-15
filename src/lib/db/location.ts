const SCHEME = 'file://';

/**
 * expo-file-system hands out a URI and op-sqlite wants a path. Opening the
 * wrong one creates an empty database beside the real one, which reads as
 * every transaction having vanished.
 */
export const pathFromUri = (uri: string): string => {
  const withoutScheme = uri.startsWith(SCHEME) ? uri.slice(SCHEME.length) : uri;

  const trimmed = withoutScheme.replace(/\/+$/, '');

  return decodeURIComponent(trimmed);
};
