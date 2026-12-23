import { sqliteTable, text, integer, index } from 'drizzle-orm/sqlite-core';

export const subscriptions = sqliteTable(
  'subscriptions',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    amountCents: integer('amount_cents').notNull(),
    currency: text('currency').notNull(),
    category: text('category').notNull(),
    billingCycle: text('billing_cycle', { enum: ['monthly', 'yearly'] }).notNull(),
    billingDay: integer('billing_day').notNull(),
    startDate: text('start_date').notNull(),
    endDate: text('end_date'),
    status: text('status', { enum: ['active', 'paused', 'cancelled'] }).notNull(),
    createdAt: text('created_at').notNull(),
  },
  (table) => ({
    statusIdx: index('idx_subscriptions_status').on(table.status),
  })
);

export const transactions = sqliteTable(
  'transactions',
  {
    id: text('id').primaryKey(),
    type: text('type', { enum: ['income', 'expense'] }).notNull(),
    amountCents: integer('amount_cents').notNull(),
    currency: text('currency').notNull(),
    description: text('description').notNull(),
    category: text('category').notNull(),
    occurredAt: text('occurred_at').notNull(),
    subscriptionId: text('subscription_id').references(() => subscriptions.id, {
      onDelete: 'set null',
    }),
    createdAt: text('created_at').notNull(),
  },
  (table) => ({
    occurredAtIdx: index('idx_transactions_occurred_at').on(table.occurredAt),
    typeOccurredAtIdx: index('idx_transactions_type_occurred_at').on(table.type, table.occurredAt),
    categoryIdx: index('idx_transactions_category').on(table.category),
    subscriptionIdIdx: index('idx_transactions_subscription_id').on(table.subscriptionId),
  })
);

export type SqliteSubscriptionSelect = typeof subscriptions.$inferSelect;
export type SqliteSubscriptionInsert = typeof subscriptions.$inferInsert;

export type SqliteTransactionSelect = typeof transactions.$inferSelect;
export type SqliteTransactionInsert = typeof transactions.$inferInsert;
