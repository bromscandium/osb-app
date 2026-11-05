import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

import { boolean, createdAt, primaryId } from './shared';

export const recurrenceFrequencies = [
  'daily',
  'weekly',
  'monthly',
  'yearly',
] as const;
export type RecurrenceFrequency = (typeof recurrenceFrequencies)[number];

export const recurrences = sqliteTable('recurrences', {
  id: primaryId(),
  frequency: text('frequency').$type<RecurrenceFrequency>().notNull(),
  interval: integer('interval').notNull().default(1),
  startsOn: text('starts_on').notNull(),
  endsOn: text('ends_on'),
  occurrenceLimit: integer('occurrence_limit'),
  nextRunAt: text('next_run_at'),
  autoPost: boolean('auto_post'),
  remindOn: integer('remind_on', { mode: 'boolean' }).notNull().default(true),
  remindDays: integer('remind_days').notNull().default(1),
  remindHour: integer('remind_hour').notNull().default(12),
  remindMinute: integer('remind_minute').notNull().default(0),
  template: text('template', { mode: 'json' }).notNull(),
  createdAt: createdAt(),
});

export type Recurrence = typeof recurrences.$inferSelect;
export type NewRecurrence = typeof recurrences.$inferInsert;
