import { Router } from 'express';
import { SubscriptionRepository } from '../../../application/ports/index.js';
import {
  createSubscriptionUseCase,
  listSubscriptionsUseCase,
  getSubscriptionByIdUseCase,
  updateSubscriptionUseCase,
  deleteSubscriptionUseCase,
} from '../../../application/use-cases/index.js';
import { asyncHandler } from '../middlewares/async-handler.js';

export function createSubscriptionsRouter(subscriptionRepo: SubscriptionRepository): Router {
  const router = Router();

  router.post(
    '/',
    asyncHandler(async (req, res) => {
      const subscription = await createSubscriptionUseCase(req.body, subscriptionRepo);
      res.status(201).json(subscription);
    })
  );

  router.get(
    '/',
    asyncHandler(async (req, res) => {
      const subscriptions = await listSubscriptionsUseCase(req.query, subscriptionRepo);
      res.status(200).json(subscriptions);
    })
  );

  router.get(
    '/:id',
    asyncHandler(async (req, res) => {
      const subscription = await getSubscriptionByIdUseCase(req.params.id, subscriptionRepo);
      res.status(200).json(subscription);
    })
  );

  router.patch(
    '/:id',
    asyncHandler(async (req, res) => {
      const subscription = await updateSubscriptionUseCase(req.params.id, req.body, subscriptionRepo);
      res.status(200).json(subscription);
    })
  );

  router.delete(
    '/:id',
    asyncHandler(async (req, res) => {
      await deleteSubscriptionUseCase(req.params.id, subscriptionRepo);
      res.status(204).send();
    })
  );

  return router;
}
