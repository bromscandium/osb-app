import { describe, expect, it } from 'bun:test';

import {
  cloudServiceById,
  cloudServices,
} from '@/features/cloud/domain/services';

describe('the cloud services offered', () => {
  it('puts Drive first, then Dropbox, then OneDrive', () => {
    expect(cloudServices.slice(0, 3).map((service) => service.id)).toEqual([
      'gdrive',
      'dropbox',
      'onedrive',
    ]);
  });

  it('leaves no service without something to talk to', () => {
    for (const service of cloudServices) {
      expect(service.providerId).not.toBeNull();
    }
  });

  it('offers those three and nothing else', () => {
    expect(cloudServices).toHaveLength(3);
    expect(cloudServiceById('webdav')).toBeNull();
  });

  it('names each of the three after the service it reaches', () => {
    for (const id of ['gdrive', 'dropbox', 'onedrive']) {
      expect(cloudServiceById(id)?.providerId).toBe(id);
    }
  });
});
