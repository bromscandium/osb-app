import { describe, expect, it } from 'bun:test';

import { faqLink, faqReturn } from '@/features/help/domain/entry';

describe('opening the help from a page', () => {
  it('remembers the page it was opened from', () => {
    expect(faqLink('ai', '/ai')).toBe('/faq/ai?from=%2Fai');
  });

  it('says nothing when it was opened from the drawer', () => {
    expect(faqLink('ai')).toBe('/faq/ai');
  });
});

describe('finding the way back', () => {
  it('takes a path', () => {
    expect(faqReturn('/accounts')).toBe('/accounts');
  });

  it('refuses anything that is not one', () => {
    expect(faqReturn(undefined)).toBeNull();
    expect(faqReturn('https://example.com')).toBeNull();
    expect(faqReturn(42)).toBeNull();
  });
});
