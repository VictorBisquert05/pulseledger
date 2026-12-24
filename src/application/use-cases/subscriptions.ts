import { z } from 'zod';
import { AmountCentsSchema, CurrencySchema, IsoDateSchema } from '../../domain/money.js';
import {
  BillingCycleSchema,
  createSubscription,
  CreateSubscriptionInput,
  Subscription,
  SubscriptionStatusSchema,
} from '../../domain/subscription.js';
import { NotFoundError, ValidationError } from '../errors.js';
import { SubscriptionFilters, SubscriptionRepository } from '../ports/subscription-repository.js';

export const SubscriptionIdParamSchema = z.string().uuid({
  message: 'El ID de la suscripción debe ser un UUID v4 válido.',
});

export const UpdateSubscriptionSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, 'El nombre no puede estar vacío.')
      .max(120, 'El nombre no puede superar los 120 caracteres.')
      .optional(),
    amountCents: AmountCentsSchema.optional(),
    currency: CurrencySchema.optional(),
    category: z
      .string()
      .trim()
      .min(1, 'La categoría no puede estar vacía.')
      .max(60, 'La categoría no puede superar los 60 caracteres.')
      .optional(),
    billingCycle: BillingCycleSchema.optional(),
    billingDay: z
      .number()
      .int('El día de cobro debe ser un número entero.')
      .min(1, 'El día de cobro debe ser al menos 1.')
      .max(31, 'El día de cobro no puede superar el 31.')
      .optional(),
    startDate: IsoDateSchema.optional(),
    endDate: IsoDateSchema.nullable().optional(),
    status: SubscriptionStatusSchema.optional(),
  })
  .superRefine((data: unknown, ctx: z.RefinementCtx) => {
    if (typeof data === 'object' && data !== null && Object.keys(data).length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'El cuerpo de la actualización no puede estar vacío.',
      });
    }
  });

export const SubscriptionFiltersQuerySchema = z.object({
  status: SubscriptionStatusSchema.optional(),
  billingCycle: BillingCycleSchema.optional(),
  category: z
    .string()
    .trim()
    .min(1, 'La categoría no puede estar vacía.')
    .max(60, 'La categoría no puede superar los 60 caracteres.')
    .optional(),
});

export async function createSubscriptionUseCase(
  input: CreateSubscriptionInput,
  subscriptionRepo: SubscriptionRepository
): Promise<Subscription> {
  const subscription = createSubscription(input);
  return subscriptionRepo.create(subscription);
}

export async function listSubscriptionsUseCase(
  filters: unknown,
  subscriptionRepo: SubscriptionRepository
): Promise<Subscription[]> {
  const parsedFilters: SubscriptionFilters = SubscriptionFiltersQuerySchema.parse(filters ?? {});
  return subscriptionRepo.findAll(parsedFilters);
}

export async function getSubscriptionByIdUseCase(
  id: unknown,
  subscriptionRepo: SubscriptionRepository
): Promise<Subscription> {
  const validId = SubscriptionIdParamSchema.parse(id);
  const subscription = await subscriptionRepo.findById(validId);
  if (!subscription) {
    throw new NotFoundError(`Suscripción con ID '${validId}' no encontrada.`);
  }
  return subscription;
}

export async function updateSubscriptionUseCase(
  id: unknown,
  input: unknown,
  subscriptionRepo: SubscriptionRepository
): Promise<Subscription> {
  const validId = SubscriptionIdParamSchema.parse(id);
  const parsedInput = UpdateSubscriptionSchema.parse(input);

  const existing = await subscriptionRepo.findById(validId);
  if (!existing) {
    throw new NotFoundError(`Suscripción con ID '${validId}' no encontrada.`);
  }

  const mergedStartDate = parsedInput.startDate ?? existing.startDate;
  const mergedEndDate =
    parsedInput.endDate !== undefined ? parsedInput.endDate : existing.endDate;

  if (mergedEndDate !== null && mergedEndDate < mergedStartDate) {
    throw new ValidationError(
      'La fecha de fin (endDate) no puede ser anterior a la fecha de inicio (startDate).',
      [
        {
          path: 'endDate',
          message:
            'La fecha de fin (endDate) no puede ser anterior a la fecha de inicio (startDate).',
        },
      ]
    );
  }

  const updated = await subscriptionRepo.update(validId, parsedInput);
  if (!updated) {
    throw new NotFoundError(`Suscripción con ID '${validId}' no encontrada.`);
  }

  return updated;
}

export async function deleteSubscriptionUseCase(
  id: unknown,
  subscriptionRepo: SubscriptionRepository
): Promise<void> {
  const validId = SubscriptionIdParamSchema.parse(id);
  const deleted = await subscriptionRepo.delete(validId);
  if (!deleted) {
    throw new NotFoundError(`Suscripción con ID '${validId}' no encontrada.`);
  }
}


