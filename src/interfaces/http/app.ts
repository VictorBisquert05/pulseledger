import express, { type Express } from 'express';
import { TransactionRepository, SubscriptionRepository } from '../../application/ports/index.js';
import { SqliteTransactionRepository, SqliteSubscriptionRepository } from '../../infrastructure/index.js';
import { notFoundHandler, errorHandler } from './middlewares/error-handler.js';
import { createTransactionsRouter } from './routes/transactions.routes.js';
import { createSubscriptionsRouter } from './routes/subscriptions.routes.js';
import { createReportsRouter } from './routes/reports.routes.js';

export interface AppDependencies {
  transactionRepository?: TransactionRepository;
  subscriptionRepository?: SubscriptionRepository;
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

  // Manejador de rutas no encontradas y middleware centralizado de errores
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}



