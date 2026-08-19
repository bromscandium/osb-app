import { describe, expect, it } from 'bun:test';

import {
  historyText,
  MOST_TURNS,
  type Said,
} from '@/features/ai/domain/history';

const turn = (from: Said['from'], text: string): Said => ({ from, text });

describe('what the model is told was said before', () => {
  it('says nothing about an empty conversation', () => {
    expect(historyText([])).toBe('');
  });

  it('names who said what', () => {
    const text = historyText([
      turn('you', 'how much on pizza?'),
      turn('assistant', '37 EUR'),
    ]);

    expect(text).toContain('Person: how much on pizza?');
    expect(text).toContain('You: 37 EUR');
  });

  it('keeps only the last few turns', () => {
    const many = Array.from({ length: 20 }, (_, index) =>
      turn('you', `question ${index}`),
    );

    const text = historyText(many);

    expect(text).toContain('question 19');
    expect(text).not.toContain('question 0:');
    expect(text.split('\n')).toHaveLength(MOST_TURNS + 1);
  });

  it('clips a turn that would swamp the prompt', () => {
    const text = historyText([turn('you', 'x'.repeat(1000))]);

    expect(text.length).toBeLessThan(500);
    expect(text).toContain('…');
  });
});
