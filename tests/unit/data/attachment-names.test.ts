import { describe, expect, it } from 'bun:test';

import {
  attachmentName,
  extensionOf,
  isPhoto,
} from '@/features/attachments/domain/names';

describe('naming an attachment', () => {
  it('keeps the extension the file arrived with', () => {
    expect(extensionOf('file:///tmp/IMG_0001.HEIC')).toBe('.heic');
    expect(extensionOf('content://media/external/images/1/photo.png')).toBe(
      '.png',
    );
  });

  it('ignores a query the picker tacked on', () => {
    expect(extensionOf('file:///tmp/a.jpg?width=100')).toBe('.jpg');
  });

  it('assumes a photo when the name says nothing', () => {
    expect(extensionOf('content://media/external/images/1')).toBe('.jpg');
    expect(extensionOf('')).toBe('.jpg');
  });

  it('names the stored file after the row that owns it', () => {
    expect(attachmentName('abc123', 'file:///tmp/receipt.png')).toBe(
      'abc123.png',
    );
  });

  it('lets nothing strange into a filename', () => {
    expect(attachmentName('abc', 'file:///tmp/a.j p"g/../x')).not.toContain(
      '/',
    );
    expect(attachmentName('abc', 'file:///tmp/x.j"pg')).toBe('abc.jpg');
  });

  it('knows a photo from anything else', () => {
    expect(isPhoto('abc.jpg')).toBe(true);
    expect(isPhoto('abc.HEIC')).toBe(true);
    expect(isPhoto('abc.pdf')).toBe(false);
  });
});
