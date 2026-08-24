import { describe, expect, it } from 'bun:test';

import { announceChange, onTableChange } from '@/lib/db/changes';

const settled = () => Promise.resolve();

describe('who hears about a changed table', () => {
  it('tells everyone listening', async () => {
    const heard: string[] = [];
    const stopA = onTableChange((table) => heard.push(`a:${table}`));
    const stopB = onTableChange((table) => heard.push(`b:${table}`));

    announceChange('transactions');
    await settled();

    stopA();
    stopB();

    expect(heard).toEqual(['a:transactions', 'b:transactions']);
  });

  it('stops telling one that let go', async () => {
    const heard: string[] = [];
    const stop = onTableChange((table) => heard.push(table));

    stop();
    announceChange('accounts');
    await settled();

    expect(heard).toEqual([]);
  });

  it('survives a listener that lets go while being told', async () => {
    const heard: string[] = [];
    const stop = onTableChange(() => stop());
    const other = onTableChange((table) => heard.push(table));

    announceChange('budgets');
    await settled();
    other();

    expect(heard).toEqual(['budgets']);
  });

  it('says a table once however many rows moved', async () => {
    const heard: string[] = [];
    const stop = onTableChange((table) => heard.push(table));

    for (let row = 0; row < 500; row += 1) announceChange('transactions');
    await settled();
    stop();

    expect(heard).toEqual(['transactions']);
  });

  it('still names every table that moved', async () => {
    const heard: string[] = [];
    const stop = onTableChange((table) => heard.push(table));

    announceChange('transactions');
    announceChange('accounts');
    announceChange('transactions');
    await settled();
    stop();

    expect([...heard].sort()).toEqual(['accounts', 'transactions']);
  });

  it('opens a fresh round after the last one was told', async () => {
    const heard: string[] = [];
    const stop = onTableChange((table) => heard.push(table));

    announceChange('tags');
    await settled();
    announceChange('tags');
    await settled();
    stop();

    expect(heard).toEqual(['tags', 'tags']);
  });
});
