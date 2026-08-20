import { describe, expect, it } from 'bun:test';

import { blocksIn, spansIn } from '@/features/help/domain/markdown';
import english from '@/lib/i18n/locales/en.json';

describe('what an article is made of', () => {
  it('reads a heading, a subheading and a paragraph apart', () => {
    const blocks = blocksIn('## One\n### Two\nThree');

    expect(blocks.map((block) => block.kind)).toEqual([
      'heading',
      'subheading',
      'paragraph',
    ]);
  });

  it('keeps the number a numbered step was written with', () => {
    const [block] = blocksIn('2. Second');

    expect(block?.kind).toBe('numbered');
    expect(block?.marker).toBe('2');
    expect(block?.text).toBe('Second');
  });

  it('reads a rule and a quote', () => {
    expect(blocksIn('---')[0]?.kind).toBe('divider');
    expect(blocksIn('> Said')[0]).toEqual({ kind: 'quote', text: 'Said' });
  });

  it('does not mistake a decimal for a numbered step', () => {
    expect(blocksIn('3.5 percent of it')[0]?.kind).toBe('paragraph');
  });

  it('drops the blank lines between blocks', () => {
    expect(blocksIn('One\n\n\nTwo')).toHaveLength(2);
  });
});

describe('the articles as written', () => {
  const faq = english.faq as unknown as Record<string, unknown>;

  const every = Object.values(faq).flatMap((articles) =>
    typeof articles === 'object' && articles !== null
      ? Object.values(articles as Record<string, { body: string }>).flatMap(
          (article) => blocksIn(article.body),
        )
      : [],
  );

  it('uses every shape the renderer knows', () => {
    const kinds = new Set(every.map((block) => block.kind));

    for (const kind of [
      'heading',
      'subheading',
      'bullet',
      'numbered',
      'quote',
      'divider',
      'paragraph',
    ]) {
      expect(kinds.has(kind as never)).toBe(true);
    }
  });

  it('never leaves a block without words, apart from a rule', () => {
    for (const block of every) {
      if (block.kind === 'divider') continue;

      expect(block.text.length).toBeGreaterThan(0);
    }
  });
});

describe('what a star pair means', () => {
  it('reads the words between two stars as their own span', () => {
    expect(spansIn('A **bold** word')).toEqual([
      { text: 'A ', strong: false },
      { text: 'bold', strong: true },
      { text: ' word', strong: false },
    ]);
  });

  it('reads a line with no stars as one plain span', () => {
    expect(spansIn('Nothing here')).toEqual([
      { text: 'Nothing here', strong: false },
    ]);
  });

  it('reads several pairs, and leaves a lone star alone', () => {
    expect(spansIn('**one** and **two**')).toHaveLength(3);
    expect(spansIn('2 * 3 = 6')).toEqual([
      { text: '2 * 3 = 6', strong: false },
    ]);
  });
});
