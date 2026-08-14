import { toBase64 } from '@/lib/secrets/cipher';
import type { CloudFile } from './types';

export const FOLDER = 'OSB';

export const joinUrl = (base: string, ...parts: string[]): string => {
  const clean = base.trim().replace(/\/+$/, '');
  const tail = parts
    .map((part) => part.replace(/^\/+|\/+$/g, ''))
    .filter((part) => part.length > 0)
    .map((part) => encodeURIComponent(part));

  return [clean, ...tail].join('/');
};

export const basicAuth = (user: string, password: string): string =>
  `Basic ${toBase64(new TextEncoder().encode(`${user}:${password}`))}`;

const HREF = /<[^>]*href[^>]*>([^<]+)<\/[^>]*href>/i;
const LENGTH = /getcontentlength[^>]*>(\d+)</i;
const MODIFIED = /getlastmodified[^>]*>([^<]+)</i;
const COLLECTION = /<[^>]*collection[^>]*\/?>/i;

const responses = (xml: string): string[] =>
  xml.split(/<[^>]*:?response[^>]*>/i).filter((block) => HREF.test(block));

export const readListing = (xml: string, base: string): CloudFile[] =>
  responses(xml).flatMap((block): CloudFile[] => {
    if (COLLECTION.test(block)) return [];

    const href = HREF.exec(block)?.[1];
    if (!href) return [];

    const path = decodeURIComponent(href.trim());
    if (path.endsWith('/') || base.endsWith(path)) return [];

    const name = path.split('/').pop() ?? path;
    if (name.length === 0) return [];

    const size = Number(LENGTH.exec(block)?.[1]);
    const when = Date.parse(MODIFIED.exec(block)?.[1] ?? '');

    return [
      {
        name,
        path,
        size: Number.isFinite(size) ? size : null,
        changedAt: Number.isFinite(when) ? new Date(when).toISOString() : null,
      },
    ];
  });
