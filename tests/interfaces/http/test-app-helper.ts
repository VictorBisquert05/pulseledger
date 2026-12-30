import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { createApp } from '../../../src/interfaces/http/app.js';
import { createTestDatabase, TestDatabaseContext } from '../../../tests/infrastructure/db-helper.js';
import { SqliteTransactionRepository } from '../../../src/infrastructure/repositories/sqlite-transaction-repository.js';
import { SqliteSubscriptionRepository } from '../../../src/infrastructure/repositories/sqlite-subscription-repository.js';
import { SqliteCategoryRepository } from '../../../src/infrastructure/repositories/sqlite-category-repository.js';
import { SqliteBudgetRepository } from '../../../src/infrastructure/repositories/sqlite-budget-repository.js';

export interface TestAppEnvironment {
  baseUrl: string;
  server: Server;
  dbContext: TestDatabaseContext;
  transactionRepository: SqliteTransactionRepository;
  subscriptionRepository: SqliteSubscriptionRepository;
  categoryRepository: SqliteCategoryRepository;
  budgetRepository: SqliteBudgetRepository;
  cleanup: () => Promise<void>;
}

export async function createTestApp(): Promise<TestAppEnvironment> {
  const dbContext = createTestDatabase();
  const transactionRepository = new SqliteTransactionRepository(dbContext.db);
  const subscriptionRepository = new SqliteSubscriptionRepository(dbContext.db);
  const categoryRepository = new SqliteCategoryRepository(dbContext.db);
  const budgetRepository = new SqliteBudgetRepository(dbContext.db);

  const app = createApp({
    transactionRepository,
    subscriptionRepository,
    categoryRepository,
    budgetRepository,
  });

  const server = await new Promise<Server>((resolve) => {
    const srv = app.listen(0, () => {
      resolve(srv);
    });
  });

  const address = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${address.port}`;

  const cleanup = async (): Promise<void> => {
    await new Promise<void>((resolve, reject) => {
      server.close((err) => {
        if (err) {
          reject(err);
          return;
        }
        resolve();
      });
    });
    dbContext.cleanup();
  };

  return {
    baseUrl,
    server,
    dbContext,
    transactionRepository,
    subscriptionRepository,
    categoryRepository,
    budgetRepository,
    cleanup,
  };
}


