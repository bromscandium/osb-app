import { describe, expect, it } from 'bun:test';

import {
  guardedAtLaunch,
  openedByWidget,
} from '@/features/security/domain/policy';

describe('what the widget is allowed to open', () => {
  it('asks for the code when the widget is told to', () => {
    expect(guardedAtLaunch(true, true, true, true)).toBe(true);
  });

  it('opens straight to the form when it is not', () => {
    expect(guardedAtLaunch(true, true, false, true)).toBe(false);
  });

  it('still guards every other way in', () => {
    expect(guardedAtLaunch(true, true, false, false)).toBe(true);
  });

  it('guards nothing when no lock is set', () => {
    expect(guardedAtLaunch(false, true, true, false)).toBe(false);
    expect(guardedAtLaunch(true, false, true, false)).toBe(false);
  });

  it('recognises the widget by the link it opens', () => {
    expect(openedByWidget('osb://quick-add?from=widget')).toBe(true);
    expect(openedByWidget('osb.dev://quick-add?from=widget')).toBe(true);
  });

  it('does not mistake an ordinary launch for the widget', () => {
    expect(openedByWidget('osb://')).toBe(false);
    expect(openedByWidget(null)).toBe(false);
    expect(openedByWidget('osb://quick-add')).toBe(false);
  });
});
