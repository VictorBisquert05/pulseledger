import { Router } from 'express';
import { BudgetRepository, CategoryRepository, TransactionRepository } from '../../../application/ports/index.js';
import {
  createBudgetUseCase,
  listBudgetsUseCase,
  getBudgetByIdUseCase,
  updateBudgetUseCase,
  deleteBudgetUseCase,
  evaluateMonthlyBudgetsUseCase,
} from '../../../application/use-cases/index.js';
import { asyncHandler } from '../middlewares/async-handler.js';

export function createBudgetsRouter(
  budgetRepo: BudgetRepository,
  categoryRepo: CategoryRepository,
  transactionRepo: TransactionRepository
): Router {
  const router = Router();

  router.post(
    '/',
    asyncHandler(async (req, res) => {
      const budget = await createBudgetUseCase(req.body, budgetRepo, categoryRepo);
      res.status(201).json(budget);
    })
  );

  router.get(
    '/evaluation',
    asyncHandler(async (req, res) => {
      const report = await evaluateMonthlyBudgetsUseCase(req.query, budgetRepo, categoryRepo, transactionRepo);
      res.status(200).json(report);
    })
  );

  router.get(
    '/',
    asyncHandler(async (req, res) => {
      const budgets = await listBudgetsUseCase(req.query, budgetRepo);
      res.status(200).json(budgets);
    })
  );

  router.get(
    '/:id',
    asyncHandler(async (req, res) => {
      const budget = await getBudgetByIdUseCase(req.params.id, budgetRepo);
      res.status(200).json(budget);
    })
  );

  router.patch(
    '/:id',
    asyncHandler(async (req, res) => {
      const budget = await updateBudgetUseCase(req.params.id, req.body, budgetRepo, categoryRepo);
      res.status(200).json(budget);
    })
  );

  router.delete(
    '/:id',
    asyncHandler(async (req, res) => {
      await deleteBudgetUseCase(req.params.id, budgetRepo);
      res.status(204).send();
    })
  );

  return router;
}
