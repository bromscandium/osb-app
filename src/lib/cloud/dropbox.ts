import * as FileSystem from 'expo-file-system/legacy';

import {
  failed,
  succeeded,
  type Credentials,
  type ProviderResult,
} from '@/lib/providers/types';
import { asString, FOLDER, readListing, remotePath } from './dropbox-files';
import type { CloudProvider } from './types';

export const DROPBOX_ID = 'dropbox';
const API = 'https://api.dropboxapi.com/2';
const CONTENT = 'https://content.dropboxapi.com/2';

const failureFor = (status: number): ProviderResult<never> => {
  if (status === 401) return failed('credentials');
  if (status === 429) return failed('rateLimited');

  return failed('network', String(status));
};

const token = (credentials: Credentials): string | null =>
  credentials.token?.trim() || null;

const call = async (
  path: string,
  held: string,
  body: unknown,
): Promise<ProviderResult<unknown>> => {
  try {
    const response = await fetch(`${API}${path}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${held}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) return failureFor(response.status);

    return succeeded(await response.json());
  } catch (error) {
    return failed(
      'network',
      error instanceof Error ? error.message : undefined,
    );
  }
};

export const dropbox: CloudProvider = {
  id: DROPBOX_ID,
  displayName: 'Dropbox',
  fields: [{ id: 'token', labelKey: 'cloud.fieldToken', secret: true }],

  upload: async (credentials, name, fileUri) => {
    const held = token(credentials);
    if (!held) return failed('credentials');

    try {
      const result = await FileSystem.uploadAsync(
        `${CONTENT}/files/upload`,
        fileUri,
        {
          httpMethod: 'POST',
          uploadType: FileSystem.FileSystemUploadType.BINARY_CONTENT,
          headers: {
            Authorization: `Bearer ${held}`,
            'Content-Type': 'application/octet-stream',
            'Dropbox-API-Arg': JSON.stringify({
              path: remotePath(name),
              mode: 'overwrite',
              mute: true,
            }),
          },
        },
      );

      if (result.status >= 400) return failureFor(result.status);

      return succeeded({
        name,
        path: remotePath(name).toLowerCase(),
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

    const result = await call('/files/list_folder', held, { path: FOLDER });

    return result.ok ? succeeded(readListing(result.value)) : result;
  },

  download: async (credentials, path, intoUri) => {
    const held = token(credentials);
    if (!held) return failed('credentials');

    const link = await call('/files/get_temporary_link', held, { path });
    if (!link.ok) return link;

    const url =
      typeof link.value === 'object' &&
      link.value !== null &&
      'link' in link.value
        ? asString(link.value.link)
        : null;

    if (!url) return failed('malformed');

    try {
      const result = await FileSystem.downloadAsync(url, intoUri);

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

    const result = await call('/files/delete_v2', held, { path });

    return result.ok ? succeeded(undefined) : result;
  },
};
