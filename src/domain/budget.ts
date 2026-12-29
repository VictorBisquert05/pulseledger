import { z } from 'zod';
import { AmountCentsSchema, CurrencySchema, YearMonthSchema } from './money.js';

export const BudgetAlertStatusSchema = z.enum(['ok', 'warning', 'exceeded']);
export type BudgetAlertStatus = z.infer<typeof BudgetAlertStatusSchema>;

export const BudgetSchema = z.object({
  id: z.string().uuid({ message: 'El ID debe ser un UUID v4 válido.' }),
  categoryId: z.string().uuid({ message: 'El ID de categoría debe ser un UUID v4 válido.' }),
  yearMonth: YearMonthSchema,
  amountCents: AmountCentsSchema,
  currency: CurrencySchema,
  warningThresholdPercent: z
    .number()
    .int('El porcentaje de umbral de aviso debe ser un número entero.')
    .min(1, 'El umbral de aviso debe ser al menos 1%.')
    .max(99, 'El umbral de aviso no puede superar el 99%.')
    .default(80),
  createdAt: z.string().datetime({ message: 'createdAt debe ser una fecha ISO 8601 válida.' }),
});

export type Budget = z.infer<typeof BudgetSchema>;

export const CreateBudgetSchema = z.object({
  id: z.string().uuid({ message: 'El ID debe ser un UUID v4 válido.' }).optional(),
  categoryId: z.string().uuid({ message: 'El ID de categoría debe ser un UUID v4 válido.' }),
  yearMonth: YearMonthSchema,
  amountCents: AmountCentsSchema,
  currency: CurrencySchema,
  warningThresholdPercent: z
    .number()
    .int('El porcentaje de umbral de aviso debe ser un número entero.')
    .min(1, 'El umbral de aviso debe ser al menos 1%.')
    .max(99, 'El umbral de aviso no puede superar el 99%.')
    .optional(),
  createdAt: z
    .string()
    .datetime({ message: 'createdAt debe ser una fecha ISO 8601 válida.' })
    .optional(),
});

export type CreateBudgetInput = z.infer<typeof CreateBudgetSchema>;

export const UpdateBudgetSchema = CreateBudgetSchema.omit({
  id: true,
  createdAt: true,
})
  .partial()
  .superRefine((data, ctx) => {
    if (Object.keys(data).length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'El cuerpo de la actualización no puede estar vacío.',
      });
    }
  });

export type UpdateBudgetInput = z.infer<typeof UpdateBudgetSchema>;

/**
 * Factoría pura para crear y validar una entidad Budget.
 * Genera automáticamente `id` (UUID v4), asigna `warningThresholdPercent` por defecto (80)
 * y `createdAt` en formato ISO 8601 si no se proveen.
 */
export function createBudget(input: CreateBudgetInput): Budget {
  const parsedInput = CreateBudgetSchema.parse(input);

  const rawBudget = {
    id: parsedInput.id ?? crypto.randomUUID(),
    categoryId: parsedInput.categoryId,
    yearMonth: parsedInput.yearMonth,
    amountCents: parsedInput.amountCents,
    currency: parsedInput.currency,
    warningThresholdPercent: parsedInput.warningThresholdPercent ?? 80,
    createdAt: parsedInput.createdAt ?? new Date().toISOString(),
  };

  return BudgetSchema.parse(rawBudget);
}
