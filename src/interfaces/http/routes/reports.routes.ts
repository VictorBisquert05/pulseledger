import { Router } from 'express';
import { TransactionRepository } from '../../../application/ports/index.js';
import { getMonthlyBalanceUseCase } from '../../../application/use-cases/index.js';
import { asyncHandler } from '../middlewares/async-handler.js';

export function createReportsRouter(transactionRepo: TransactionRepository): Router {
  const router = Router();

  router.get(
    '/monthly-balance',
    asyncHandler(async (req, res) => {
      const balance = await getMonthlyBalanceUseCase(req.query, transactionRepo);
      res.status(200).json(balance);
    })
  );

  return router;
}
