import { describe, expect, it } from 'bun:test';

import { accountTypeIcon } from '@/features/accounts/domain/type-icon';
import { balanceTone } from '@/features/accounts/domain/balance-tone';
import { isIconName } from '@/components/icons/names';

describe('accountTypeIcon', () => {
  it('knows the kinds a ledger actually holds', () => {
    expect(accountTypeIcon('Cash', 'asset')).toBe('Banknote');
    expect(accountTypeIcon('Bank', 'asset')).toBe('Landmark');
    expect(accountTypeIcon('Credit card', 'liability')).toBe('CreditCard');
    expect(accountTypeIcon('Savings', 'asset')).toBe('PiggyBank');
    expect(accountTypeIcon('Cryptocurrency', 'asset')).toBe('Bitcoin');
  });

  it('reads a name written in Ukrainian too', () => {
    expect(accountTypeIcon('Готівка', 'asset')).toBe('Banknote');
    expect(accountTypeIcon('Банк', 'asset')).toBe('Landmark');
  });

  it('falls back to the group when the name says nothing', () => {
    expect(accountTypeIcon('Whatever', 'asset')).toBe('Wallet');
    expect(accountTypeIcon('Whatever', 'liability')).toBe('CreditCard');
    expect(accountTypeIcon(null, null)).toBe('Shapes');
  });

  it('only ever names an icon the registry has', () => {
    for (const name of ['Cash', 'Loan', 'Vault', 'Nothing', null]) {
      expect(isIconName(accountTypeIcon(name, 'asset'))).toBe(true);
    }
  });
});

describe('balanceTone', () => {
  it('colours what is owed differently from what is held', () => {
    expect(balanceTone(-1)).toBe('expense');
    expect(balanceTone(1)).toBe('income');
  });

  it('leaves an empty account grey rather than green', () => {
    expect(balanceTone(0)).toBe('muted');
  });
});
