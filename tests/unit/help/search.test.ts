import { describe, expect, it } from 'bun:test';

import { HELP_SECTIONS } from '@/features/help/domain/articles';
import {
  lit,
  score,
  search,
  type Searchable,
} from '@/features/help/domain/search';

const entries: Searchable[] = [
  {
    sectionId: 'ai',
    articleId: 'key',
    title: 'The key and the money',
    summary: 'You bring your own key',
    body: 'An API key is read from secure storage at runtime.',
  },
  {
    sectionId: 'ai',
    articleId: 'kept',
    title: 'What is kept',
    summary: 'The conversation lives on the device',
    body: 'It clears itself after a day untouched.',
  },
];

describe('finding an article', () => {
  it('matches letters in order, not only whole words', () => {
    expect(score('conversation', 'convo')).toBeGreaterThan(0);
  });

  it('refuses a letter that never arrives', () => {
    expect(score('conversation', 'zebra')).toBe(0);
  });

  it('rewards a word start over a letter buried inside', () => {
    expect(score('the key', 'key')).toBeGreaterThan(score('monkey', 'key'));
  });

  it('puts a title match above a body match', () => {
    const [first] = search(entries, 'key');

    expect(first?.articleId).toBe('key');
  });

  it('finds nothing for an empty search rather than everything', () => {
    expect(search(entries, '   ')).toEqual([]);
  });

  it('names the word it matched, so it can be shown lit', () => {
    const [first] = search(entries, 'secure');

    expect(first?.matched).toBe('secure');
  });
});

describe('marking what was searched for', () => {
  it('splits around every occurrence', () => {
    const pieces = lit('a key opens a key lock', 'key');

    expect(pieces.filter((piece) => piece.lit)).toHaveLength(2);
    expect(pieces.map((piece) => piece.text).join('')).toBe(
      'a key opens a key lock',
    );
  });

  it('keeps the letters as they were written', () => {
    const pieces = lit('The Key', 'key');

    expect(pieces.find((piece) => piece.lit)?.text).toBe('Key');
  });

  it('leaves the text whole when nothing was searched', () => {
    expect(lit('untouched', '')).toEqual([{ text: 'untouched', lit: false }]);
  });
});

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

  it('finds the article about keys by a word from its body', () => {
    const entries = HELP_SECTIONS.flatMap((section) =>
      section.articles.map((article) => ({
        sectionId: section.id,
        articleId: article.id,
        title: article.title,
        summary: article.summary,
        body: article.body,
      })),
    );

    expect(search(entries, 'quota')[0]?.articleId).toBe('key');
  });
});
