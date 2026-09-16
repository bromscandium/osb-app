import type { TranslationKey } from '@/lib/i18n/keys';
import type { HelpSection } from './articles';

type Read = (key: TranslationKey) => string;

const folded = (value: string): string => value.trim().toLocaleLowerCase();

export const matchingSections = (
  sections: readonly HelpSection[],
  query: string,
  read: Read,
): HelpSection[] => {
  const needle = folded(query);

  if (needle.length === 0) return [...sections];

  return sections
    .map((section) => ({
      ...section,
      articles: section.articles.filter(
        (article) =>
          folded(read(article.title)).includes(needle) ||
          folded(read(article.summary)).includes(needle) ||
          folded(read(article.body)).includes(needle),
      ),
    }))
    .filter((section) => section.articles.length > 0);
};
