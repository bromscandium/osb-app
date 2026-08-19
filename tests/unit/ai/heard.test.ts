import { describe, expect, it } from 'bun:test';

import {
  heardSomething,
  QUIET_DB,
  SHORTEST_MS,
} from '@/features/ai/domain/heard';

describe('heardSomething', () => {
  it('takes a long enough take with a voice in it', () => {
    expect(heardSomething(-12, 2000)).toBe(true);
  });

  it('turns down a room that only breathed', () => {
    expect(heardSomething(-60, 4000)).toBe(false);
    expect(heardSomething(QUIET_DB, 4000)).toBe(false);
  });

  it('turns down a tap that lasted no time', () => {
    expect(heardSomething(-5, SHORTEST_MS - 1)).toBe(false);
  });
});
