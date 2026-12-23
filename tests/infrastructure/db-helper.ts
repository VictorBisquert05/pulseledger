import Database from 'better-sqlite3';
import { AppDatabase, createDatabase } from '../../src/infrastructure/db/client.js';
import { runMigrations } from '../../src/infrastructure/db/migrate.js';

export interface TestDatabaseContext {
  db: AppDatabase;
  sqlite: Database.Database;
  cleanup: () => void;
}

export function createTestDatabase(): TestDatabaseContext {
  const { db, sqlite } = createDatabase(':memory:');
  runMigrations(db);

  return {
    db,
    sqlite,
    cleanup: () => {
      if (sqlite.open) {
        sqlite.close();
      }
    },
  };
}


