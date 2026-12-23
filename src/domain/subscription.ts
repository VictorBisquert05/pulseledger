import { z } from 'zod';
import { AmountCentsSchema, CurrencySchema, IsoDateSchema } from './money.js';

export const BillingCycleSchema = z.enum(['monthly', 'yearly']);
export type BillingCycle = z.infer<typeof BillingCycleSchema>;

export const SubscriptionStatusSchema = z.enum(['active', 'paused', 'cancelled']);
export type SubscriptionStatus = z.infer<typeof SubscriptionStatusSchema>;

export const SubscriptionSchema = z
  .object({
    id: z.string().uuid({ message: 'El ID debe ser un UUID v4 válido.' }),
    name: z
      .string()
      .trim()
      .min(1, 'El nombre no puede estar vacío.')
      .max(120, 'El nombre no puede superar los 120 caracteres.'),
    amountCents: AmountCentsSchema,
    currency: CurrencySchema,
    category: z
      .string()
      .trim()
      .min(1, 'La categoría no puede estar vacía.')
      .max(60, 'La categoría no puede superar los 60 caracteres.'),
    billingCycle: BillingCycleSchema,
    billingDay: z
      .number()
      .int('El día de cobro debe ser un número entero.')
      .min(1, 'El día de cobro debe ser al menos 1.')
      .max(31, 'El día de cobro no puede superar el 31.'),
    startDate: IsoDateSchema,
    endDate: IsoDateSchema.nullable().default(null),
    status: SubscriptionStatusSchema.default('active'),
    createdAt: z.string().datetime({ message: 'createdAt debe ser una fecha ISO 8601 válida.' }),
  })
  .superRefine((data, ctx) => {
    if (data.endDate !== null && data.endDate < data.startDate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'La fecha de fin (endDate) no puede ser anterior a la fecha de inicio (startDate).',
        path: ['endDate'],
      });
    }
  });

export type Subscription = z.infer<typeof SubscriptionSchema>;

export const CreateSubscriptionSchema = z
  .object({
    id: z.string().uuid({ message: 'El ID debe ser un UUID v4 válido.' }).optional(),
    name: z
      .string()
      .trim()
      .min(1, 'El nombre no puede estar vacío.')
      .max(120, 'El nombre no puede superar los 120 caracteres.'),
    amountCents: AmountCentsSchema,
    currency: CurrencySchema,
    category: z
      .string()
      .trim()
      .min(1, 'La categoría no puede estar vacía.')
      .max(60, 'La categoría no puede superar los 60 caracteres.'),
    billingCycle: BillingCycleSchema,
    billingDay: z
      .number()
      .int('El día de cobro debe ser un número entero.')
      .min(1, 'El día de cobro debe ser al menos 1.')
      .max(31, 'El día de cobro no puede superar el 31.'),
    startDate: IsoDateSchema,
    endDate: IsoDateSchema.nullable().optional(),
    status: SubscriptionStatusSchema.optional(),
    createdAt: z
      .string()
      .datetime({ message: 'createdAt debe ser una fecha ISO 8601 válida.' })
      .optional(),
  })
  .superRefine((data, ctx) => {
    if (data.endDate !== undefined && data.endDate !== null && data.endDate < data.startDate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'La fecha de fin (endDate) no puede ser anterior a la fecha de inicio (startDate).',
        path: ['endDate'],
      });
    }
  });

export type CreateSubscriptionInput = z.infer<typeof CreateSubscriptionSchema>;

/**
 * Factoría pura para crear y validar una entidad Subscription.
 * Asigna valores por defecto para id, endDate (null), status ('active') y createdAt si no se proveen.
 */
export function createSubscription(input: CreateSubscriptionInput): Subscription {
  const parsedInput = CreateSubscriptionSchema.parse(input);

  const rawSubscription = {
    id: parsedInput.id ?? crypto.randomUUID(),
    name: parsedInput.name,
    amountCents: parsedInput.amountCents,
    currency: parsedInput.currency,
    category: parsedInput.category,
    billingCycle: parsedInput.billingCycle,
    billingDay: parsedInput.billingDay,
    startDate: parsedInput.startDate,
    endDate: parsedInput.endDate ?? null,
    status: parsedInput.status ?? 'active',
    createdAt: parsedInput.createdAt ?? new Date().toISOString(),
  };

  return SubscriptionSchema.parse(rawSubscription);
}

/**
 * Calcula el equivalente mensual en céntimos de una suscripción de forma pura.
 * Si la suscripción no está activa ('active'), retorna 0.
 * Si el ciclo es 'monthly', retorna su importe íntegro.
 * Si el ciclo es 'yearly', retorna el importe anual dividido por 12 redondeado al céntimo más cercano.
 */
export function getMonthlyEquivalentCents(subscription: Subscription): number {
  const validated = SubscriptionSchema.parse(subscription);

  if (validated.status !== 'active') {
    return 0;
  }

  if (validated.billingCycle === 'monthly') {
    return validated.amountCents;
  }

  // yearly
  return Math.round(validated.amountCents / 12);
}
