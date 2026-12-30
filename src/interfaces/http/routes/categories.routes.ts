import { Router } from 'express';
import { CategoryRepository, BudgetRepository } from '../../../application/ports/index.js';
import {
  createCategoryUseCase,
  listCategoriesUseCase,
  getCategoryByIdUseCase,
  updateCategoryUseCase,
  deleteCategoryUseCase,
} from '../../../application/use-cases/index.js';
import { asyncHandler } from '../middlewares/async-handler.js';

export function createCategoriesRouter(
  categoryRepo: CategoryRepository,
  budgetRepo: BudgetRepository
): Router {
  const router = Router();

  router.post(
    '/',
    asyncHandler(async (req, res) => {
      const category = await createCategoryUseCase(req.body, categoryRepo);
      res.status(201).json(category);
    })
  );

  router.get(
    '/',
    asyncHandler(async (req, res) => {
      const categories = await listCategoriesUseCase(req.query, categoryRepo);
      res.status(200).json(categories);
    })
  );

  router.get(
    '/:id',
    asyncHandler(async (req, res) => {
      const category = await getCategoryByIdUseCase(req.params.id, categoryRepo);
      res.status(200).json(category);
    })
  );

  router.patch(
    '/:id',
    asyncHandler(async (req, res) => {
      const category = await updateCategoryUseCase(req.params.id, req.body, categoryRepo);
      res.status(200).json(category);
    })
  );

  router.delete(
    '/:id',
    asyncHandler(async (req, res) => {
      await deleteCategoryUseCase(req.params.id, categoryRepo, budgetRepo);
      res.status(204).send();
    })
  );

  return router;
}
