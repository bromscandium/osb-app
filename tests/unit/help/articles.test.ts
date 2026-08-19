import { describe, expect, it } from 'bun:test';

import {
  articleById,
  HELP_SECTIONS,
  sectionById,
} from '@/features/help/domain/articles';

describe('the help itself', () => {
  it('has an article for every question the assistant raises', () => {
    const [section] = HELP_SECTIONS;

    expect(section?.articles.map((entry) => entry.id)).toEqual([
      'sees',
      'modes',
      'key',
      'kept',
      'wrong',
    ]);
  });

  it('gives every article a title, a summary and a body', () => {
    for (const section of HELP_SECTIONS) {
      for (const article of section.articles) {
        expect(article.title.length).toBeGreaterThan(0);
        expect(article.summary.length).toBeGreaterThan(0);
        expect(article.body.length).toBeGreaterThan(200);
      }
    }
  });

  it('finds a section and an article by the ids a route carries', () => {
    expect(sectionById('ai')?.articles).toHaveLength(5);
    expect(articleById('ai', 'key')?.title).toContain('key');
  });

  it('knows nothing of a section or article that does not exist', () => {
    expect(sectionById('nope')).toBeNull();
    expect(articleById('ai', 'nope')).toBeNull();
  });
});
