import { z } from 'zod';
import { AmountCentsSchema, CurrencySchema, IsoDateSchema } from './money.js';

export const TransactionTypeSchema = z.enum(['income', 'expense']);
export type TransactionType = z.infer<typeof TransactionTypeSchema>;

export const TransactionSchema = z.object({
  id: z.string().uuid({ message: 'El ID debe ser un UUID v4 válido.' }),
  type: TransactionTypeSchema,
  amountCents: AmountCentsSchema,
  currency: CurrencySchema,
  description: z
    .string()
    .trim()
    .min(1, 'La descripción no puede estar vacía.')
    .max(200, 'La descripción no puede superar los 200 caracteres.'),
  category: z
    .string()
    .trim()
    .min(1, 'La categoría no puede estar vacía.')
    .max(60, 'La categoría no puede superar los 60 caracteres.'),
  occurredAt: IsoDateSchema,
  subscriptionId: z
    .string()
    .uuid({ message: 'El subscriptionId debe ser un UUID v4 válido.' })
    .nullable()
    .default(null),
  createdAt: z.string().datetime({ message: 'createdAt debe ser una fecha ISO 8601 válida.' }),
});

export type Transaction = z.infer<typeof TransactionSchema>;

export const CreateTransactionSchema = z.object({
  id: z.string().uuid({ message: 'El ID debe ser un UUID v4 válido.' }).optional(),
  type: TransactionTypeSchema,
  amountCents: AmountCentsSchema,
  currency: CurrencySchema,
  description: z
    .string()
    .trim()
    .min(1, 'La descripción no puede estar vacía.')
    .max(200, 'La descripción no puede superar los 200 caracteres.'),
  category: z
    .string()
    .trim()
    .min(1, 'La categoría no puede estar vacía.')
    .max(60, 'La categoría no puede superar los 60 caracteres.'),
  occurredAt: IsoDateSchema,
  subscriptionId: z
    .string()
    .uuid({ message: 'El subscriptionId debe ser un UUID v4 válido.' })
    .nullable()
    .optional(),
  createdAt: z
    .string()
    .datetime({ message: 'createdAt debe ser una fecha ISO 8601 válida.' })
    .optional(),
});

export type CreateTransactionInput = z.infer<typeof CreateTransactionSchema>;

/**
 * Factoría pura para crear y validar una entidad Transaction.
 * Si no se proveen `id`, `subscriptionId` o `createdAt`, asigna valores por defecto válidos.
 */
export function createTransaction(input: CreateTransactionInput): Transaction {
  const parsedInput = CreateTransactionSchema.parse(input);

  const rawTransaction = {
    id: parsedInput.id ?? crypto.randomUUID(),
    type: parsedInput.type,
    amountCents: parsedInput.amountCents,
    currency: parsedInput.currency,
    description: parsedInput.description,
    category: parsedInput.category,
    occurredAt: parsedInput.occurredAt,
    subscriptionId: parsedInput.subscriptionId ?? null,
    createdAt: parsedInput.createdAt ?? new Date().toISOString(),
  };

  return TransactionSchema.parse(rawTransaction);
}
