import { z } from 'zod';
import { CurrencySchema, IsoDateSchema } from '../../domain/money.js';
import {
  createTransaction,
  CreateTransactionInput,
  CreateTransactionSchema,
  Transaction,
  TransactionTypeSchema,
} from '../../domain/transaction.js';
import { NotFoundError } from '../errors.js';
import { SubscriptionRepository } from '../ports/subscription-repository.js';
import { TransactionFilters, TransactionRepository } from '../ports/transaction-repository.js';

export const TransactionIdParamSchema = z.string().uuid({
  message: 'El ID de la transacción debe ser un UUID v4 válido.',
});

export const UpdateTransactionSchema = CreateTransactionSchema.partial().superRefine(
  (data, ctx) => {
    if (Object.keys(data).length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'El cuerpo de la actualización no puede estar vacío.',
      });
    }
  }
);

export const TransactionFiltersQuerySchema = z
  .object({
    type: TransactionTypeSchema.optional(),
    category: z
      .string()
      .trim()
      .min(1, 'La categoría no puede estar vacía.')
      .max(60, 'La categoría no puede superar los 60 caracteres.')
      .optional(),
    currency: CurrencySchema.optional(),
    fromDate: IsoDateSchema.optional(),
    toDate: IsoDateSchema.optional(),
    subscriptionId: z
      .string()
      .uuid({ message: 'El subscriptionId del filtro debe ser un UUID v4 válido.' })
      .optional(),
  })
  .superRefine((data, ctx) => {
    if (data.fromDate && data.toDate && data.fromDate > data.toDate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'La fecha de inicio (fromDate) no puede ser posterior a la fecha de fin (toDate).',
        path: ['fromDate'],
      });
    }
  });

export async function createTransactionUseCase(
  input: CreateTransactionInput,
  transactionRepo: TransactionRepository,
  subscriptionRepo: SubscriptionRepository
): Promise<Transaction> {
  const parsedInput = CreateTransactionSchema.parse(input);

  if (parsedInput.subscriptionId !== null && parsedInput.subscriptionId !== undefined) {
    const subscription = await subscriptionRepo.findById(parsedInput.subscriptionId);
    if (!subscription) {
      throw new NotFoundError(
        `La suscripción vinculada con ID '${parsedInput.subscriptionId}' no existe.`
      );
    }
  }

  const transaction = createTransaction(parsedInput);
  return transactionRepo.create(transaction);
}

export async function listTransactionsUseCase(
  filters: unknown,
  transactionRepo: TransactionRepository
): Promise<Transaction[]> {
  const parsedFilters: TransactionFilters = TransactionFiltersQuerySchema.parse(filters ?? {});
  return transactionRepo.findAll(parsedFilters);
}

export async function getTransactionByIdUseCase(
  id: unknown,
  transactionRepo: TransactionRepository
): Promise<Transaction> {
  const validId = TransactionIdParamSchema.parse(id);
  const transaction = await transactionRepo.findById(validId);
  if (!transaction) {
    throw new NotFoundError(`Transacción con ID '${validId}' no encontrada.`);
  }
  return transaction;
}

export async function updateTransactionUseCase(
  id: unknown,
  input: unknown,
  transactionRepo: TransactionRepository,
  subscriptionRepo: SubscriptionRepository
): Promise<Transaction> {
  const validId = TransactionIdParamSchema.parse(id);
  const parsedInput = UpdateTransactionSchema.parse(input);

  const existing = await transactionRepo.findById(validId);
  if (!existing) {
    throw new NotFoundError(`Transacción con ID '${validId}' no encontrada.`);
  }

  if (parsedInput.subscriptionId !== undefined && parsedInput.subscriptionId !== null) {
    const subscription = await subscriptionRepo.findById(parsedInput.subscriptionId);
    if (!subscription) {
      throw new NotFoundError(
        `La suscripción vinculada con ID '${parsedInput.subscriptionId}' no existe.`
      );
    }
  }

  const updated = await transactionRepo.update(validId, parsedInput);
  if (!updated) {
    throw new NotFoundError(`Transacción con ID '${validId}' no encontrada.`);
  }

  return updated;
}

export async function deleteTransactionUseCase(
  id: unknown,
  transactionRepo: TransactionRepository
): Promise<void> {
  const validId = TransactionIdParamSchema.parse(id);
  const deleted = await transactionRepo.delete(validId);
  if (!deleted) {
    throw new NotFoundError(`Transacción con ID '${validId}' no encontrada.`);
  }
}

