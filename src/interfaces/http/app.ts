import express, { type Express } from 'express';
import { TransactionRepository, SubscriptionRepository } from '../../application/ports/index.js';
import { SqliteTransactionRepository, SqliteSubscriptionRepository } from '../../infrastructure/index.js';
import { notFoundHandler, errorHandler } from './middlewares/error-handler.js';

export interface AppDependencies {
  transactionRepository?: TransactionRepository;
  subscriptionRepository?: SubscriptionRepository;
}

export function createApp(deps?: AppDependencies): Express {
  const app = express();

  app.use(express.json());

  // Resolución perezosa de repositorios por defecto para evitar crear la BD en disco al llamar a createApp() sin dependencias (ej. /health)
  const _getTransactionRepo = (): TransactionRepository => {
    return deps?.transactionRepository ?? new SqliteTransactionRepository();
  };

  const _getSubscriptionRepo = (): SubscriptionRepository => {
    return deps?.subscriptionRepository ?? new SqliteSubscriptionRepository();
  };
  // Uso explícito para evitar warnings de no-used
  void _getTransactionRepo;
  void _getSubscriptionRepo;

  app.get('/health', (_req, res) => {
    res.status(200).json({
      status: 'ok',
      timestamp: new Date().toISOString(),
    });
  });

  // Manejador de rutas no encontradas y middleware centralizado de errores
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}


