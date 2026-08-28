import { describe, expect, it } from 'bun:test';

import { faqLink } from '@/features/help/domain/entry';

describe('opening a section of the help', () => {
  it('names the route rather than spelling out a path', () => {
    expect(faqLink('ai')).toEqual({
      pathname: '/faq/[section]',
      params: { section: 'ai' },
    });
  });

  it('carries whichever section was asked for', () => {
    expect(faqLink('budgets')).toEqual({
      pathname: '/faq/[section]',
      params: { section: 'budgets' },
    });
  });
});
