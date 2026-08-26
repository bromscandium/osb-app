import { describe, expect, it } from 'bun:test';

import english from '@/lib/i18n/locales/en.json';
import {
  articleById,
  HELP_SECTIONS,
  sectionById,
} from '@/features/help/domain/articles';

type Written = { title: string; summary: string; body: string };

const faq = english.faq as unknown as Record<
  string,
  Record<string, Written> | string
>;

const written = (key: string): Written | null => {
  const [, section, article] = key.split('.');
  const held = section === undefined ? undefined : faq[section];

  return typeof held === 'object' && article !== undefined
    ? (held[article] ?? null)
    : null;
};

describe('the help itself', () => {
  it('answers for every part of the app', () => {
    expect(HELP_SECTIONS.map((section) => section.id)).toEqual([
      'doing',
      'money',
      'accounts',
      'currency',
      'data',
      'security',
      'notices',
      'budgets',
      'reports',
      'rhythm',
      'ai',
    ]);
  });

  it('has the words behind every key it names', () => {
    for (const section of HELP_SECTIONS) {
      for (const article of section.articles) {
        const words = written(article.title);

        expect(words).not.toBeNull();
        expect(words?.title.length).toBeGreaterThan(0);
        expect(words?.summary.length).toBeGreaterThan(0);
        expect(words?.body.length).toBeGreaterThan(200);
      }
    }
  });

  it('writes no article the sections do not point at', () => {
    const named = new Set(
      HELP_SECTIONS.flatMap((section) =>
        section.articles.map((article) =>
          article.title.split('.').slice(1, 3).join('.'),
        ),
      ),
    );

    const stored = Object.entries(faq).flatMap(([section, articles]) =>
      typeof articles === 'object'
        ? Object.keys(articles).map((article) => `${section}.${article}`)
        : [],
    );

    expect(stored.filter((entry) => !named.has(entry))).toEqual([]);
  });

  it('finds a section and an article by the ids a route carries', () => {
    expect(sectionById('ai')?.articles).toHaveLength(5);
    expect(articleById('ai', 'key')?.title).toBe('faq.ai.key.title');
  });

  it('knows nothing of a section or article that does not exist', () => {
    expect(sectionById('nope')).toBeNull();
    expect(articleById('ai', 'nope')).toBeNull();
  });
});
