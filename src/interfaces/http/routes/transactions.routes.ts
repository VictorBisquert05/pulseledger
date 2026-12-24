import { Router } from 'express';
import { TransactionRepository, SubscriptionRepository } from '../../../application/ports/index.js';
import {
  createTransactionUseCase,
  listTransactionsUseCase,
  getTransactionByIdUseCase,
  updateTransactionUseCase,
  deleteTransactionUseCase,
} from '../../../application/use-cases/index.js';
import { asyncHandler } from '../middlewares/async-handler.js';

export function createTransactionsRouter(
  transactionRepo: TransactionRepository,
  subscriptionRepo: SubscriptionRepository
): Router {
  const router = Router();

  router.post(
    '/',
    asyncHandler(async (req, res) => {
      const transaction = await createTransactionUseCase(req.body, transactionRepo, subscriptionRepo);
      res.status(201).json(transaction);
    })
  );

  router.get(
    '/',
    asyncHandler(async (req, res) => {
      const transactions = await listTransactionsUseCase(req.query, transactionRepo);
      res.status(200).json(transactions);
    })
  );

  router.get(
    '/:id',
    asyncHandler(async (req, res) => {
      const transaction = await getTransactionByIdUseCase(req.params.id, transactionRepo);
      res.status(200).json(transaction);
    })
  );

  router.patch(
    '/:id',
    asyncHandler(async (req, res) => {
      const transaction = await updateTransactionUseCase(
        req.params.id,
        req.body,
        transactionRepo,
        subscriptionRepo
      );
      res.status(200).json(transaction);
    })
  );

  router.delete(
    '/:id',
    asyncHandler(async (req, res) => {
      await deleteTransactionUseCase(req.params.id, transactionRepo);
      res.status(204).send();
    })
  );

  return router;
}
