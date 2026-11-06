import { describe, expect, it } from 'bun:test';

import { drainLog } from '@/lib/log';
import {
  keyboardAtBack,
  keyboardOutcome,
  logBack,
  navigatorOutcome,
  stackOutcome,
} from '@/features/navigation/domain/back-log';

describe('a back press', () => {
  it('reads the keyboard, an echo first', () => {
    expect(keyboardAtBack(true, true)).toBe('justClosed');
    expect(keyboardAtBack(false, true)).toBe('justClosed');
    expect(keyboardAtBack(true, false)).toBe('open');
    expect(keyboardAtBack(false, false)).toBe('closed');
  });

  it('closes an open keyboard and ignores the echo of one just closed', () => {
    expect(keyboardOutcome('open')).toBe('keyboard');
    expect(keyboardOutcome('justClosed')).toBe('ignored');
    expect(keyboardOutcome('closed')).toBeNull();
  });

  it('tells a sheet from a screen handler', () => {
    expect(stackOutcome(true, 1)).toBe('sheet');
    expect(stackOutcome(true, 0)).toBe('handled');
    expect(stackOutcome(false, 2)).toBeNull();
  });

  it('pops a page or leaves the app', () => {
    expect(navigatorOutcome(true)).toBe('page');
    expect(navigatorOutcome(false)).toBe('app');
  });

  it('writes one line with source, keyboard and outcome', () => {
    drainLog();
    logBack('gesture', 'justClosed', 'ignored');

    expect(drainLog()[0]?.slice(25)).toBe(
      'INFO  ui ui.back source=gesture keyboard=justClosed outcome=ignored',
    );
  });
});
