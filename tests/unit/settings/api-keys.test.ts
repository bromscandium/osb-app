import { describe, expect, it } from 'bun:test';

import {
  KEY_SLOTS,
  keySections,
  SECTION_HINTS,
  SECTION_TITLES,
  slotsIn,
} from '@/features/settings/domain/api-keys';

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

  it('sends every slot somewhere a key can be got', () => {
    for (const slot of KEY_SLOTS) {
      expect(slot.url.startsWith('https://')).toBe(true);
    }
  });
});
