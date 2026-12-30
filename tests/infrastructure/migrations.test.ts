import { test, expect } from 'vitest';
import { createTestDatabase } from './db-helper.js';

test('runMigrations applies 0000 and 0001 successfully on :memory:', () => {
  const context = createTestDatabase();
  try {
    const tables = context.sqlite
      .prepare("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name;")
      .all() as { name: string }[];

    const tableNames = tables.map((t) => t.name);
    expect(tableNames).toContain('subscriptions');
    expect(tableNames).toContain('transactions');
    expect(tableNames).toContain('categories');
    expect(tableNames).toContain('budgets');
  } finally {
    context.cleanup();
  }
});
