import { describe, expect, it } from 'bun:test';

import {
  faqLink,
  faqReturn,
  FAQ_FROM_ROUTES,
} from '@/features/help/domain/entry';

describe('opening the help from a page', () => {
  it('remembers the page it was opened from', () => {
    expect(faqLink('ai', '/ai')).toEqual({
      pathname: '/faq/[section]',
      params: { section: 'ai', from: '/ai' },
    });
  });

  it('says nothing when it was opened from the drawer', () => {
    expect(faqLink('ai')).toEqual({
      pathname: '/faq/[section]',
      params: { section: 'ai' },
    });
  });
});

describe('finding the way back', () => {
  it('takes a page the app actually has', () => {
    expect(faqReturn('/accounts')).toBe('/accounts');
    expect(faqReturn('/')).toBe('/');
  });

  it('refuses anything else, so a path cannot be smuggled in', () => {
    expect(faqReturn(undefined)).toBeNull();
    expect(faqReturn('https://example.com')).toBeNull();
    expect(faqReturn('/nowhere')).toBeNull();
    expect(faqReturn(42)).toBeNull();
  });

  it('recognises every page a help button sits on', () => {
    for (const route of FAQ_FROM_ROUTES) expect(faqReturn(route)).toBe(route);
  });
});
