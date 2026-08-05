import { describe, expect, it } from 'bun:test';

import { canDelete, retirementFor } from '@/lib/db/retire';

describe('retiring a referenced thing', () => {
  it('deletes only what nothing points at', () => {
    expect(canDelete(0)).toBe(true);
    expect(retirementFor(0)).toBe('delete');
  });

  it('archives anything a transaction still refers to', () => {
    expect(canDelete(1)).toBe(false);
    expect(retirementFor(1)).toBe('archive');
    expect(retirementFor(1970)).toBe('archive');
  });
});
