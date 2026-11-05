import { describe, expect, it } from 'bun:test';

import {
  guardedAtLaunch,
  openedByWidget,
} from '@/features/security/domain/policy';

const PASS = '0d7d1f2c-2f0e-4a1a-9a1e-5b6c7d8e9f01';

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

  it('recognises the widget by the pass only this install knows', () => {
    expect(openedByWidget(`osb://quick-add?from=${PASS}`, PASS)).toBe(true);
    expect(openedByWidget(`osb.dev://quick-add?from=${PASS}`, PASS)).toBe(true);
  });

  it('does not mistake an ordinary launch for the widget', () => {
    expect(openedByWidget('osb://', PASS)).toBe(false);
    expect(openedByWidget(null, PASS)).toBe(false);
    expect(openedByWidget('osb://quick-add', PASS)).toBe(false);
  });

  it('turns away a link another app guessed at', () => {
    expect(openedByWidget('osb://quick-add?from=widget', PASS)).toBe(false);
    expect(openedByWidget(`osb://quick-add?from=${PASS}`, null)).toBe(false);
    expect(openedByWidget(`osb://quick-add?from=${PASS}`, '')).toBe(false);
  });
});
