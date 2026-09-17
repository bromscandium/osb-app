import { Database } from 'bun:sqlite';
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'bun:test';

const files = readdirSync('drizzle')
  .filter((name) => name.endsWith('.sql'))
  .sort();

const upTo = 18;

const apply = (sqlite: Database, file: string) => {
  const text = readFileSync(`drizzle/${file}`, 'utf8');

  for (const part of text.split('--> statement-breakpoint')) {
    const statement = part.trim();

    if (statement.length > 0) sqlite.run(statement);
  }
};

const seeded = () => {
  const sqlite = new Database(':memory:');

  for (const file of files.slice(0, upTo)) apply(sqlite, file);

  sqlite.run("INSERT INTO currencies (code, name) VALUES ('UAH', 'Hryvnia')");
  sqlite.run(
    "INSERT INTO account_types (id, name, \"group\") VALUES ('type', 'Bank', 'asset')",
  );
  sqlite.run(
    "INSERT INTO accounts (id, name, type_id, currency) VALUES ('acc', 'Wallet', 'type', 'UAH')",
  );
  sqlite.run("INSERT INTO payees (id, name) VALUES ('pay', 'Milk, Bread')");
  sqlite.run(
    "INSERT INTO transactions (id, type, amount, currency, occurred_at, account_id, payee_id) VALUES ('tx', 'expense', -1000000, 'UAH', '2026-01-01T00:00:00.000Z', 'acc', 'pay')",
  );
  sqlite.run("INSERT INTO tags (id, name) VALUES ('tag', 'Groceries')");
  sqlite.run(
    "INSERT INTO transaction_tags (transaction_id, tag_id) VALUES ('tx', 'tag')",
  );
  sqlite.run(
    "INSERT INTO attachments (id, transaction_id, uri) VALUES ('att', 'tx', 'file:///receipt.jpg')",
  );

  return sqlite;
};

const countOf = (sqlite: Database, table: string) =>
  sqlite
    .query<{ total: number }, []>(`SELECT COUNT(*) AS total FROM ${table}`)
    .get()?.total ?? -1;

describe('the payee migrations', () => {
  it('keep tags, attachments and items when the ledger already holds rows', () => {
    const sqlite = seeded();

    sqlite.run('PRAGMA foreign_keys = OFF;');
    sqlite.run('BEGIN');

    for (const file of files.slice(upTo)) apply(sqlite, file);

    sqlite.run('COMMIT');
    sqlite.run('PRAGMA foreign_keys = ON;');

    expect(countOf(sqlite, 'transactions')).toBe(1);
    expect(countOf(sqlite, 'items')).toBe(2);
    expect(countOf(sqlite, 'transaction_items')).toBe(2);
    expect(countOf(sqlite, 'transaction_tags')).toBe(1);
    expect(countOf(sqlite, 'attachments')).toBe(1);
    expect(sqlite.query('PRAGMA foreign_key_check').all()).toEqual([]);
  });
});
