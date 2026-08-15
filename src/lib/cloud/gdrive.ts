import * as FileSystem from 'expo-file-system/legacy';

import {
  failed,
  succeeded,
  type Credentials,
  type ProviderResult,
} from '@/lib/providers/types';
import type { CloudFile, CloudProvider } from './types';

export const GDRIVE_ID = 'gdrive';

const API = 'https://www.googleapis.com/drive/v3';
const UPLOAD = 'https://www.googleapis.com/upload/drive/v3/files';
const SPACE = 'appDataFolder';

const failureFor = (status: number): ProviderResult<never> => {
  if (status === 401 || status === 403) return failed('credentials');
  if (status === 429) return failed('rateLimited');

  return failed('network', String(status));
};

const token = (credentials: Credentials): string | null =>
  credentials.token?.trim() || null;

const at = (value: unknown, key: string): unknown =>
  typeof value === 'object' && value !== null && key in value
    ? (value as Record<string, unknown>)[key]
    : undefined;

const asText = (value: unknown): string | null =>
  typeof value === 'string' && value.length > 0 ? value : null;

const readFiles = (payload: unknown): CloudFile[] => {
  const rows = at(payload, 'files');

  if (!Array.isArray(rows)) return [];

  return rows.flatMap((row: unknown): CloudFile[] => {
    const id = asText(at(row, 'id'));
    const name = asText(at(row, 'name'));

    if (!id || !name) return [];

    const size = asText(at(row, 'size'));

    return [
      {
        name,
        path: id,
        size: size === null ? null : Number(size),
        changedAt: asText(at(row, 'modifiedTime')),
      },
    ];
  });
};

const call = async (
  url: string,
  held: string,
  init: RequestInit = {},
): Promise<ProviderResult<unknown>> => {
  try {
    const response = await fetch(url, {
      ...init,
      headers: { Authorization: `Bearer ${held}`, ...init.headers },
    });

    if (!response.ok) return failureFor(response.status);
    if (response.status === 204) return succeeded(null);

    return succeeded(await response.json());
  } catch (error) {
    return failed(
      'network',
      error instanceof Error ? error.message : undefined,
    );
  }
};

const idFor = async (held: string, name: string): Promise<string | null> => {
  const found = await call(
    `${API}/files?spaces=${SPACE}&fields=files(id,name)&q=${encodeURIComponent(`name='${name}'`)}`,
    held,
  );

  if (!found.ok) return null;

  return readFiles(found.value)[0]?.path ?? null;
};

export const gdrive: CloudProvider = {
  id: GDRIVE_ID,
  displayName: 'Google Drive',
  fields: [{ id: 'token', labelKey: 'cloud.fieldToken', secret: true }],

  upload: async (credentials, name, fileUri) => {
    const held = token(credentials);
    if (!held) return failed('credentials');

    const existing = await idFor(held, name);

    try {
      const result = await FileSystem.uploadAsync(
        existing
          ? `${UPLOAD}/${existing}?uploadType=media`
          : `${UPLOAD}?uploadType=media`,
        fileUri,
        {
          httpMethod: existing ? 'PATCH' : 'POST',
          uploadType: FileSystem.FileSystemUploadType.BINARY_CONTENT,
          headers: {
            Authorization: `Bearer ${held}`,
            'Content-Type': 'application/octet-stream',
          },
        },
      );

      if (result.status >= 400) return failureFor(result.status);

      const id = asText(at(JSON.parse(result.body) as unknown, 'id'));
      if (!id) return failed('malformed');

      if (!existing) {
        const named = await call(`${API}/files/${id}`, held, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, parents: [SPACE] }),
        });

        if (!named.ok) return named;
      }

      return succeeded({
        name,
        path: id,
        size: null,
        changedAt: new Date().toISOString(),
      });
    } catch (error) {
      return failed(
        'network',
        error instanceof Error ? error.message : undefined,
      );
    }
  },

  list: async (credentials) => {
    const held = token(credentials);
    if (!held) return failed('credentials');

    const result = await call(
      `${API}/files?spaces=${SPACE}&fields=files(id,name,size,modifiedTime)&orderBy=modifiedTime desc`,
      held,
    );

    return result.ok ? succeeded(readFiles(result.value)) : result;
  },

  download: async (credentials, path, intoUri) => {
    const held = token(credentials);
    if (!held) return failed('credentials');

    try {
      const result = await FileSystem.downloadAsync(
        `${API}/files/${path}?alt=media`,
        intoUri,
        { headers: { Authorization: `Bearer ${held}` } },
      );

      if (result.status >= 400) return failureFor(result.status);

      return succeeded(result.uri);
    } catch (error) {
      return failed(
        'network',
        error instanceof Error ? error.message : undefined,
      );
    }
  },

  remove: async (credentials, path) => {
    const held = token(credentials);
    if (!held) return failed('credentials');

    const result = await call(`${API}/files/${path}`, held, {
      method: 'DELETE',
    });

    return result.ok ? succeeded(undefined) : result;
  },
};
