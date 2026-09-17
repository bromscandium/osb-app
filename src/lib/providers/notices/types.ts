export interface Notice {
  packageName: string;
  title: string;
  text: string;
  postedAt: string;
}

export type Direction = 'expense' | 'income';

export interface Reading {
  direction: Direction;
  amount: number;
  currency: string;
  accountAmount: number | null;
  accountCurrency: string | null;
  merchant: string | null;
  card: string | null;
}

export interface BankApp {
  institutionId: string;
  packages: readonly string[];
  defaultCurrency: string | null;
}

export interface ParsedNotice extends Reading {
  institutionId: string;
  occurredAt: string;
  source: string;
}
