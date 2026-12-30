import { sqliteTable, text, integer, index, uniqueIndex } from 'drizzle-orm/sqlite-core';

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

export const categories = sqliteTable(
  'categories',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    normalizedName: text('normalized_name').notNull(),
    kind: text('kind', { enum: ['expense', 'income', 'both'] }).notNull(),
    color: text('color'),
    createdAt: text('created_at').notNull(),
  },
  (table) => ({
    normalizedNameIdx: uniqueIndex('idx_categories_normalized_name').on(table.normalizedName),
  })
);

export const budgets = sqliteTable(
  'budgets',
  {
    id: text('id').primaryKey(),
    categoryId: text('category_id')
      .notNull()
      .references(() => categories.id, {
        onDelete: 'restrict',
      }),
    yearMonth: text('year_month').notNull(),
    amountCents: integer('amount_cents').notNull(),
    currency: text('currency').notNull(),
    warningThresholdPercent: integer('warning_threshold_percent').notNull(),
    createdAt: text('created_at').notNull(),
  },
  (table) => ({
    categoryIdIdx: index('idx_budgets_category_id').on(table.categoryId),
    categoryMonthCurrencyUniqueIdx: uniqueIndex('uq_budgets_category_month_currency').on(
      table.categoryId,
      table.yearMonth,
      table.currency,
    ),
    yearMonthIdx: index('idx_budgets_year_month').on(table.yearMonth),
  }),
);

export type SqliteSubscriptionSelect = typeof subscriptions.$inferSelect;
export type SqliteSubscriptionInsert = typeof subscriptions.$inferInsert;

export type SqliteTransactionSelect = typeof transactions.$inferSelect;
export type SqliteTransactionInsert = typeof transactions.$inferInsert;

export type SqliteCategorySelect = typeof categories.$inferSelect;
export type SqliteCategoryInsert = typeof categories.$inferInsert;

export type SqliteBudgetSelect = typeof budgets.$inferSelect;
export type SqliteBudgetInsert = typeof budgets.$inferInsert;

