import { describe, expect, it } from 'bun:test';

import { askSteadily } from '@/features/ai/domain/steady-ask';
import { failed, succeeded } from '@/lib/providers/types';

const instant = () => Promise.resolve();

describe('asking steadily', () => {
  it('answers on the first try without touching the fallback', async () => {
    const asked: string[] = [];
    const answered = await askSteadily(
      (model) => {
        asked.push(model);
        return Promise.resolve(succeeded('ok'));
      },
      'big',
      'small',
      instant,
    );

    expect(asked).toEqual(['big']);
    expect(answered.fellBack).toBe(false);
  });

  it('retries a busy model, then hands over to the fallback', async () => {
    const asked: string[] = [];
    const answered = await askSteadily(
      (model) => {
        asked.push(model);
        return Promise.resolve(
          model === 'big' ? failed('unavailable') : succeeded('ok'),
        );
      },
      'big',
      'small',
      instant,
    );

    expect(asked).toEqual(['big', 'big', 'small']);
    expect(answered).toMatchObject({ model: 'small', fellBack: true });
    expect(answered.result.ok).toBe(true);
  });

  it('does not retry a refused key', async () => {
    const asked: string[] = [];
    const answered = await askSteadily(
      (model) => {
        asked.push(model);
        return Promise.resolve(failed('credentials'));
      },
      'big',
      'small',
      instant,
    );

    expect(asked).toEqual(['big']);
    expect(answered.fellBack).toBe(false);
  });
});
