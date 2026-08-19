export interface Notice {
  packageName: string;
  title: string;
  text: string;
  postedAt: string;
}

export type Direction = 'expense' | 'income';

export interface NoticePattern {
  match: RegExp;
  direction: Direction;
  amount: number;
  currency: readonly number[];
  merchant: readonly number[];
  card: readonly number[];
}

export interface NoticeTemplate {
  institutionId: string;
  packages: readonly string[];
  defaultCurrency: string;
  patterns: readonly NoticePattern[];
}

export interface ParsedNotice {
  institutionId: string;
  direction: Direction;
  amount: number;
  currency: string;
  merchant: string | null;
  card: string | null;
  occurredAt: string;
  source: string;
}
