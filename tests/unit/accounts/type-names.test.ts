import { describe, expect, it } from 'bun:test';

import {
  canonicalType,
  sameType,
  typeKey,
  typeLabel,
} from '@/features/accounts/domain/type-names';

describe('canonicalType', () => {
  it('ignores case and stray spacing', () => {
    expect(canonicalType('  Credit   Card ')).toBe('credit card');
  });
});

describe('typeKey', () => {
  it('knows the names we ship under', () => {
    expect(typeKey('Cash')).toBe('accounts.types.cash');
    expect(typeKey('Cryptocurrency')).toBe('accounts.types.crypto');
  });

  it('knows the names an import may bring', () => {
    expect(typeKey('Credit card')).toBe(typeKey('Card'));
    expect(typeKey('Loans')).toBe(typeKey('Loan'));
  });

  it('leaves a name it does not know alone', () => {
    expect(typeKey('Broker XYZ')).toBeNull();
  });
});

describe('sameType', () => {
  it('joins the two names for one thing', () => {
    expect(sameType('Credit card', 'Card')).toBe(true);
    expect(sameType('Loan', 'Loans')).toBe(true);
  });

  it('keeps different things apart', () => {
    expect(sameType('Cash', 'Bank')).toBe(false);
    expect(sameType('Broker XYZ', 'Broker ABC')).toBe(false);
  });

  it('still matches two unknown names spelled the same', () => {
    expect(sameType('Broker XYZ', 'broker  xyz')).toBe(true);
  });
});

describe('typeLabel', () => {
  it('translates what it knows', () => {
    expect(typeLabel('Cash', () => 'Готівка')).toBe('Готівка');
  });

  it('shows an imported name as it arrived', () => {
    expect(typeLabel('Broker XYZ', () => 'never')).toBe('Broker XYZ');
  });
});
