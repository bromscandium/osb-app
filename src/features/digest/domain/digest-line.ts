import type { DailyDigest } from './daily-digest';

export interface DigestWords {
  yesterday: string;
  tomorrow: string;
  spent: string;
  drafts: string | null;
}

export const digestLine = (digest: DailyDigest, words: DigestWords): string =>
  [
    digest.slices.length > 0
      ? `${words.yesterday}: ${words.spent} · ${digest.slices
          .map((slice) => slice.name)
          .join(', ')}`
      : null,
    digest.due.length > 0
      ? `${words.tomorrow}: ${digest.due.map((due) => due.name).join(', ')}`
      : null,
    words.drafts,
  ]
    .filter((part): part is string => part !== null)
    .join('\n');
