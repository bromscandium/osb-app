import { describe, expect, it } from 'bun:test';

import { announceChange, onTableChange } from '@/lib/db/changes';

describe('who hears about a changed table', () => {
  it('tells everyone listening', () => {
    const heard: string[] = [];
    const stopA = onTableChange((table) => heard.push(`a:${table}`));
    const stopB = onTableChange((table) => heard.push(`b:${table}`));

    announceChange('transactions');

    stopA();
    stopB();

    expect(heard).toEqual(['a:transactions', 'b:transactions']);
  });

  it('stops telling one that let go', () => {
    const heard: string[] = [];
    const stop = onTableChange((table) => heard.push(table));

    stop();
    announceChange('accounts');

    expect(heard).toEqual([]);
  });

  it('survives a listener that lets go while being told', () => {
    const heard: string[] = [];
    const stop = onTableChange(() => stop());
    const other = onTableChange((table) => heard.push(table));

    announceChange('budgets');
    other();

    expect(heard).toEqual(['budgets']);
  });
});
