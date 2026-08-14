import * as FileSystem from 'expo-file-system/legacy';

import {
  failed,
  succeeded,
  type Credentials,
  type ProviderResult,
} from '@/lib/providers/types';
import { basicAuth, FOLDER, joinUrl, readListing } from './dav';
import type { CloudProvider } from './types';

export const WEBDAV_ID = 'webdav';

interface Access {
  url: string;
  headers: Record<string, string>;
}

const access = (credentials: Credentials): Access | null => {
  const url = credentials.url?.trim();
  const user = credentials.user?.trim();
  const password = credentials.password ?? '';

  if (!url || !user || password.length === 0) return null;

  return {
    url: joinUrl(url, FOLDER),
    headers: { Authorization: basicAuth(user, password) },
  };
};

const failureFor = (status: number): ProviderResult<never> => {
  if (status === 401 || status === 403) return failed('credentials');
  if (status === 429) return failed('rateLimited');

  return failed('network', String(status));
};

const ensureFolder = async (at: Access): Promise<void> => {
  try {
    await fetch(at.url, { method: 'MKCOL', headers: at.headers });
  } catch {
    return;
  }
};

export const webdav: CloudProvider = {
  id: WEBDAV_ID,
  displayName: 'WebDAV',
  fields: [
    { id: 'url', labelKey: 'cloud.fieldUrl', secret: false },
    { id: 'user', labelKey: 'cloud.fieldUser', secret: false },
    { id: 'password', labelKey: 'cloud.fieldPassword', secret: true },
  ],

  upload: async (credentials, name, fileUri) => {
    const at = access(credentials);
    if (!at) return failed('credentials');

    await ensureFolder(at);

    try {
      const result = await FileSystem.uploadAsync(
        joinUrl(at.url, name),
        fileUri,
        {
          httpMethod: 'PUT',
          uploadType: FileSystem.FileSystemUploadType.BINARY_CONTENT,
          headers: at.headers,
        },
      );

      if (result.status >= 400) return failureFor(result.status);

      return succeeded({
        name,
        path: joinUrl(at.url, name),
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
    const at = access(credentials);
    if (!at) return failed('credentials');

    try {
      const response = await fetch(at.url, {
        method: 'PROPFIND',
        headers: { ...at.headers, Depth: '1' },
      });

      if (response.status === 404) return succeeded([]);
      if (!response.ok) return failureFor(response.status);

      return succeeded(readListing(await response.text(), at.url));
    } catch (error) {
      return failed(
        'network',
        error instanceof Error ? error.message : undefined,
      );
    }
  },

  download: async (credentials, path, intoUri) => {
    const at = access(credentials);
    if (!at) return failed('credentials');

    try {
      const result = await FileSystem.downloadAsync(path, intoUri, {
        headers: at.headers,
      });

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
    const at = access(credentials);
    if (!at) return failed('credentials');

    try {
      const response = await fetch(path, {
        method: 'DELETE',
        headers: at.headers,
      });

      if (!response.ok && response.status !== 404) {
        return failureFor(response.status);
      }

      return succeeded(undefined);
    } catch (error) {
      return failed(
        'network',
        error instanceof Error ? error.message : undefined,
      );
    }
  },
};
