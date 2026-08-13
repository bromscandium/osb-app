import { describe, expect, it } from 'bun:test';

import {
  KEY_SLOTS,
  keySections,
  SECTION_HINTS,
  SECTION_TITLES,
  slotsIn,
  keyTabs,
  sectionsIn,
  TAB_TITLES,
} from '@/features/settings/domain/api-keys';
import { canCheck, checkKey } from '@/features/settings/domain/key-checks';

describe('the keys a person can hold', () => {
  it('gives every section a title and a hint', () => {
    for (const section of keySections) {
      expect(SECTION_TITLES[section]).toBeTruthy();
      expect(SECTION_HINTS[section]).toBeTruthy();
    }
  });

  it('files every slot under a section that exists', () => {
    for (const slot of KEY_SLOTS) {
      expect(keySections).toContain(slot.section);
    }
  });

  it('leaves no section without a slot', () => {
    for (const section of keySections) {
      expect(slotsIn(section).length).toBeGreaterThan(0);
    }
  });

  it('identifies each key once', () => {
    const ids = KEY_SLOTS.map((slot) => slot.id);

    expect(new Set(ids).size).toBe(ids.length);
  });

  it('keeps the metals key under the id it was already stored with', () => {
    expect(KEY_SLOTS.map((slot) => slot.id)).toContain('rates.metalsApiKey');
  });

  it('offers more than one AI provider, since the assistant chooses', () => {
    expect(slotsIn('ai').length).toBeGreaterThan(1);
  });

  it('can check every key it offers to hold', () => {
    for (const slot of KEY_SLOTS) {
      expect(canCheck(slot.id)).toBe(true);
    }
  });

  it('shows every section under exactly one tab', () => {
    const seen = keyTabs.flatMap((tab) => sectionsIn(tab));

    expect([...seen].sort()).toEqual([...keySections].sort());
    expect(new Set(seen).size).toBe(seen.length);
  });

  it('names every tab', () => {
    for (const tab of keyTabs) expect(TAB_TITLES[tab]).toBeTruthy();
  });

  it('refuses to judge a key it was given nothing for', async () => {
    expect(await checkKey('ai.gemini', '   ')).toBe('unknown');
    expect(await checkKey('nonsense', 'abc')).toBe('unknown');
  });
});

describe('where a key is kept', () => {
  it('gives every slot an id namespaced by what it is for', () => {
    for (const slot of KEY_SLOTS) {
      expect(slot.id).toMatch(/^(banking|ai|rates)\./);
    }
  });

  it('files a slot under the section its id names', () => {
    for (const slot of KEY_SLOTS) {
      const [namespace] = slot.id.split('.');
      const expected = slot.section === 'metals' ? 'rates' : slot.section;

      expect(namespace).toBe(expected);
    }
  });
});
