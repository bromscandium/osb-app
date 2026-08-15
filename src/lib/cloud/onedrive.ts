import * as FileSystem from 'expo-file-system/legacy';

import {
  failed,
  succeeded,
  type Credentials,
  type ProviderResult,
} from '@/lib/providers/types';
import type { CloudFile, CloudProvider } from './types';

export const ONEDRIVE_ID = 'onedrive';

const API = 'https://graph.microsoft.com/v1.0/me/drive/special/approot';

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
  const rows = at(payload, 'value');

  if (!Array.isArray(rows)) return [];

  return rows.flatMap((row: unknown): CloudFile[] => {
    const name = asText(at(row, 'name'));

    if (!name) return [];

    const size = at(row, 'size');

    return [
      {
        name,
        path: name,
        size: typeof size === 'number' ? size : null,
        changedAt: asText(at(row, 'lastModifiedDateTime')),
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

export const onedrive: CloudProvider = {
  id: ONEDRIVE_ID,
  displayName: 'OneDrive',
  fields: [{ id: 'token', labelKey: 'cloud.fieldToken', secret: true }],

  upload: async (credentials, name, fileUri) => {
    const held = token(credentials);
    if (!held) return failed('credentials');

    try {
      const result = await FileSystem.uploadAsync(
        `${API}:/${encodeURIComponent(name)}:/content`,
        fileUri,
        {
          httpMethod: 'PUT',
          uploadType: FileSystem.FileSystemUploadType.BINARY_CONTENT,
          headers: {
            Authorization: `Bearer ${held}`,
            'Content-Type': 'application/octet-stream',
          },
        },
      );

      if (result.status >= 400) return failureFor(result.status);

      return succeeded({
        name,
        path: name,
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

    const result = await call(`${API}/children`, held);

    return result.ok ? succeeded(readFiles(result.value)) : result;
  },

  download: async (credentials, path, intoUri) => {
    const held = token(credentials);
    if (!held) return failed('credentials');

    try {
      const result = await FileSystem.downloadAsync(
        `${API}:/${encodeURIComponent(path)}:/content`,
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

    const result = await call(`${API}:/${encodeURIComponent(path)}`, held, {
      method: 'DELETE',
    });

    return result.ok ? succeeded(undefined) : result;
  },
};
