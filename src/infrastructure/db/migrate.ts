import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { db } from './client.js';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export async function runMigrations(): Promise<void> {
  // Path to migrations folder relative to compiled or source file
  const migrationsFolder = path.resolve(__dirname, '../../../drizzle');
  migrate(db, { migrationsFolder });
}
