import express, { type Express } from 'express';
import { TransactionRepository, SubscriptionRepository, CategoryRepository, BudgetRepository } from '../../application/ports/index.js';
import { SqliteTransactionRepository, SqliteSubscriptionRepository, SqliteCategoryRepository, SqliteBudgetRepository } from '../../infrastructure/index.js';
import { notFoundHandler, errorHandler } from './middlewares/error-handler.js';
import { createTransactionsRouter } from './routes/transactions.routes.js';
import { createSubscriptionsRouter } from './routes/subscriptions.routes.js';
import { createReportsRouter } from './routes/reports.routes.js';
import { createCategoriesRouter } from './routes/categories.routes.js';
import { createBudgetsRouter } from './routes/budgets.routes.js';

export interface AppDependencies {
  transactionRepository?: TransactionRepository;
  subscriptionRepository?: SubscriptionRepository;
  categoryRepository?: CategoryRepository;
  budgetRepository?: BudgetRepository;
}

export function createApp(deps?: AppDependencies): Express {
  const app = express();

  app.use(express.json());

  // Resolución perezosa de repositorios por defecto para evitar crear la BD en disco al llamar a createApp() sin dependencias (ej. /health)
  const getTransactionRepo = (): TransactionRepository => {
    return deps?.transactionRepository ?? new SqliteTransactionRepository();
  };

  const getSubscriptionRepo = (): SubscriptionRepository => {
    return deps?.subscriptionRepository ?? new SqliteSubscriptionRepository();
  };

  const getCategoryRepo = (): CategoryRepository => {
    return deps?.categoryRepository ?? new SqliteCategoryRepository();
  };

  const getBudgetRepo = (): BudgetRepository => {
    return deps?.budgetRepository ?? new SqliteBudgetRepository();
  };

  app.get('/health', (_req, res) => {
    res.status(200).json({
      status: 'ok',
      timestamp: new Date().toISOString(),
    });
  });

  // Montaje de rutas REST con repositorios resueltos perezosamente
  app.use('/transactions', createTransactionsRouter(getTransactionRepo(), getSubscriptionRepo()));
  app.use('/subscriptions', createSubscriptionsRouter(getSubscriptionRepo()));
  app.use('/reports', createReportsRouter(getTransactionRepo()));
  app.use('/categories', createCategoriesRouter(getCategoryRepo(), getBudgetRepo()));
  app.use('/budgets', createBudgetsRouter(getBudgetRepo(), getCategoryRepo(), getTransactionRepo()));

  // Manejador de rutas no encontradas y middleware centralizado de errores
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}





