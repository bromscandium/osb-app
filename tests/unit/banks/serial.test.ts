import { describe, expect, it } from 'bun:test';

import { oneAtATime } from '@/features/banks/domain/serial';

describe('oneAtATime', () => {
  it('joins a call already in flight and starts afresh once it settles', async () => {
    let runs = 0;
    let release = () => undefined as void;
    const run = oneAtATime(
      () =>
        new Promise<number>((resolve) => {
          runs += 1;
          release = () => resolve(runs);
        }),
    );

    const first = run();
    const second = run();
    release();

    expect(await first).toBe(1);
    expect(await second).toBe(1);
    expect(runs).toBe(1);

    const third = run();
    release();
    expect(await third).toBe(2);
  });

  it('frees the slot after a failure', async () => {
    let fail = true;
    const run = oneAtATime(() =>
      fail ? Promise.reject(new Error('x')) : Promise.resolve('ok'),
    );

    expect(run()).rejects.toThrow('x');
    await Promise.resolve();
    fail = false;
    expect(await run()).toBe('ok');
  });
});
