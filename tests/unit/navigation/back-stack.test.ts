import { describe, expect, test } from 'bun:test';

import {
  backDepth,
  backGuarded,
  holdBase,
  pressBack,
  pushBack,
} from '@/features/navigation/domain/back-stack';

describe('back stack', () => {
  test('nobody holds the press when the stack is empty', () => {
    expect(pressBack()).toBe(false);
  });

  test('the newest handler is asked first', () => {
    const asked: string[] = [];

    const dropOne = pushBack(() => {
      asked.push('one');

      return false;
    });

    const dropTwo = pushBack(() => {
      asked.push('two');

      return true;
    });

    expect(pressBack()).toBe(true);
    expect(asked).toEqual(['two']);

    dropTwo();
    dropOne();
  });

  test('a handler that declines lets the older one answer', () => {
    const asked: string[] = [];

    const dropOne = pushBack(() => {
      asked.push('one');

      return true;
    });

    const dropTwo = pushBack(() => {
      asked.push('two');

      return false;
    });

    expect(pressBack()).toBe(true);
    expect(asked).toEqual(['two', 'one']);

    dropTwo();
    dropOne();
  });

  test('dropping removes exactly one handler', () => {
    const press = () => false;

    const dropOne = pushBack(press);
    const dropTwo = pushBack(press);

    expect(backDepth()).toBe(2);

    dropOne();

    expect(backDepth()).toBe(1);

    dropTwo();

    expect(backDepth()).toBe(0);
  });

  test('a guard makes the whole stack guarded', () => {
    const drop = pushBack(
      () => false,
      () => true,
    );

    expect(backGuarded()).toBe(true);

    drop();

    expect(backGuarded()).toBe(false);
  });

  test('a handler with no guard never guards', () => {
    const drop = pushBack(() => false);

    expect(backGuarded()).toBe(false);

    drop();
  });

  test('dropping twice leaves the others alone', () => {
    const drop = pushBack(() => false);
    const other = pushBack(() => false);

    drop();
    drop();

    expect(backDepth()).toBe(1);

    other();
  });
});

describe('the fallback handler', () => {
  test('is asked only after everyone else declines', () => {
    const asked: string[] = [];

    const dropBase = holdBase(() => {
      asked.push('base');

      return true;
    });

    const dropTop = pushBack(() => {
      asked.push('top');

      return false;
    });

    expect(pressBack()).toBe(true);
    expect(asked).toEqual(['top', 'base']);

    dropTop();
    dropBase();
  });

  test('never answers while a screen holds the press', () => {
    const asked: string[] = [];

    const dropBase = holdBase(() => {
      asked.push('base');

      return true;
    });

    const dropTop = pushBack(() => true);

    expect(pressBack()).toBe(true);
    expect(asked).toEqual([]);

    dropTop();
    dropBase();
  });

  test('does not count towards the guard or the depth', () => {
    const dropBase = holdBase(() => true);

    expect(backDepth()).toBe(0);
    expect(backGuarded()).toBe(false);

    dropBase();
  });
});
