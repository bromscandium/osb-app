import type { CloudFile } from './types';

export const FOLDER = '/OSB';

export const remotePath = (name: string): string => `${FOLDER}/${name}`;

export interface DropboxEntry {
  '.tag'?: unknown;
  name?: unknown;
  path_lower?: unknown;
  size?: unknown;
  server_modified?: unknown;
}

export const asString = (value: unknown): string | null =>
  typeof value === 'string' && value.length > 0 ? value : null;

export const readListing = (payload: unknown): CloudFile[] => {
  const entries =
    typeof payload === 'object' && payload !== null && 'entries' in payload
      ? payload.entries
      : null;

  if (!Array.isArray(entries)) return [];

  return entries.flatMap((entry: DropboxEntry): CloudFile[] => {
    if (entry['.tag'] !== 'file') return [];

    const name = asString(entry.name);
    const path = asString(entry.path_lower);

    if (!name || !path) return [];

    const changed = asString(entry.server_modified);

    return [
      {
        name,
        path,
        size: typeof entry.size === 'number' ? entry.size : null,
        changedAt: changed ?? null,
      },
    ];
  });
};
