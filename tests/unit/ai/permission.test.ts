import { describe, expect, it } from 'bun:test';

import { NEEDS_WRITE, writeWanted } from '@/features/ai/domain/permission';

describe('writeWanted', () => {
  it('sees the token on its own', () => {
    expect(writeWanted(NEEDS_WRITE)).toBe(true);
    expect(writeWanted(` ${NEEDS_WRITE}.\n`)).toBe(true);
    expect(writeWanted(`"${NEEDS_WRITE}"`)).toBe(true);
  });

  it('sees it at the end of a sentence the model wrote around it', () => {
    expect(writeWanted(`I cannot do that here — ${NEEDS_WRITE}`)).toBe(true);
  });

  it('leaves an ordinary answer alone', () => {
    expect(writeWanted('You spent 240 UAH on groceries last week.')).toBe(
      false,
    );
    expect(writeWanted('')).toBe(false);
  });
});
