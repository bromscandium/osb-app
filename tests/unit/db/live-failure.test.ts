import { describe, expect, it } from 'bun:test';

type Resolve<T> = (rows: T) => void;
type Reject = (failure: unknown) => void;

interface Runnable<T> {
  then: (resolve: Resolve<T>, reject?: Reject) => unknown;
}

const settled = <T>(rows: T): Runnable<T> => ({
  then: (resolve) => resolve(rows),
});

const failed = (why: unknown): Runnable<never> => ({
  then: (_resolve, reject) => reject?.(why),
});

const read = <T>(source: Runnable<T>) => {
  let data: T | undefined;
  let error: Error | undefined;

  source.then(
    (rows) => {
      error = undefined;
      data = rows;
    },
    (failure: unknown) => {
      error = failure instanceof Error ? failure : new Error('failed');
    },
  );

  return { data, error };
};

describe('what a live read reports when the query fails', () => {
  it('hands back the rows when it works', () => {
    expect(read(settled([1, 2])).data).toEqual([1, 2]);
    expect(read(settled([1, 2])).error).toBeUndefined();
  });

  it('keeps the failure instead of dropping it', () => {
    const held = read(failed(new Error('locked')));

    expect(held.error?.message).toBe('locked');
    expect(held.data).toBeUndefined();
  });

  it('wraps something thrown that was never an error', () => {
    expect(read(failed('gone')).error).toBeInstanceOf(Error);
  });

  it('tells a failure apart from an empty result', () => {
    const empty = read(settled([]));
    const broken = read(failed(new Error('locked')));

    expect(empty.error).toBeUndefined();
    expect(broken.error).toBeDefined();
    expect(empty.data).toEqual([]);
    expect(broken.data).toBeUndefined();
  });
});
