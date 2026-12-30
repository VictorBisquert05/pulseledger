import { z } from 'zod';
import {
  CreateBudgetSchema,
  UpdateBudgetSchema,
  createBudget,
  UpdateBudgetInput,
  Budget,
} from '../../domain/budget.js';
import { ConflictError, NotFoundError } from '../errors.js';
import { BudgetFilters, BudgetRepository } from '../ports/budget-repository.js';
import { CategoryRepository } from '../ports/category-repository.js';
import { YearMonthSchema, CurrencySchema } from '../../domain/money.js';

export const BudgetIdParamSchema = z.string().uuid({
  message: 'El ID del presupuesto debe ser un UUID v4 válido.',
});

export const BudgetFiltersQuerySchema = z.object({
  categoryId: z.string().uuid({ message: 'El ID de categoría debe ser un UUID v4 válido.' }).optional(),
  yearMonth: YearMonthSchema.optional(),
  currency: CurrencySchema.optional(),
});

function isUniqueConstraintError(error: unknown): boolean {
  const visited = new Set<unknown>();
  let current: unknown = error;

  while (current && typeof current === 'object' && !visited.has(current)) {
    visited.add(current);

    const record = current as { code?: unknown; message?: unknown; cause?: unknown };
    const code = typeof record.code === 'string' ? record.code : '';
    const message = typeof record.message === 'string' ? record.message : '';

    if (
      code === 'SQLITE_CONSTRAINT_UNIQUE' ||
      code === 'SQLITE_CONSTRAINT_PRIMARYKEY' ||
      message.includes('UNIQUE constraint failed')
    ) {
      return true;
    }

    current = record.cause;
  }

  return false;
}

function normalizeCurrency(currency: string): string {
  return currency.trim().toUpperCase();
}

export async function createBudgetUseCase(
  input: unknown,
  budgetRepo: BudgetRepository,
  categoryRepo: CategoryRepository
): Promise<Budget> {
  const parsedInput = CreateBudgetSchema.parse(input);

  const category = await categoryRepo.findById(parsedInput.categoryId);
  if (!category) {
    throw new NotFoundError(`Categoría con ID '${parsedInput.categoryId}' no encontrada.`);
  }

  const existing = await budgetRepo.findByCategoryMonthCurrency(
    parsedInput.categoryId,
    parsedInput.yearMonth,
    parsedInput.currency
  );
  if (existing) {
    throw new ConflictError(
      `Ya existe un presupuesto para la categoría '${category.name}' en el periodo ${parsedInput.yearMonth} (${parsedInput.currency}).`
    );
  }

  const budget = createBudget(parsedInput);

  try {
    return await budgetRepo.create(budget);
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new ConflictError(
        `Ya existe un presupuesto para la categoría en el periodo ${parsedInput.yearMonth} (${parsedInput.currency}).`
      );
    }
    throw error;
  }
}

export async function listBudgetsUseCase(
  filters: unknown,
  budgetRepo: BudgetRepository,
): Promise<Budget[]> {
  const parsedFilters: BudgetFilters = BudgetFiltersQuerySchema.parse(filters ?? {});
  const normalizedFilters: BudgetFilters = {
    ...parsedFilters,
    ...(parsedFilters.currency !== undefined
      ? { currency: normalizeCurrency(parsedFilters.currency) }
      : {}),
  };

  return budgetRepo.findAll(normalizedFilters);
}

export async function getBudgetByIdUseCase(
  id: unknown,
  budgetRepo: BudgetRepository
): Promise<Budget> {
  const validId = BudgetIdParamSchema.parse(id);
  const budget = await budgetRepo.findById(validId);
  if (!budget) {
    throw new NotFoundError(`Presupuesto con ID '${validId}' no encontrado.`);
  }
  return budget;
}

export async function updateBudgetUseCase(
  id: unknown,
  input: unknown,
  budgetRepo: BudgetRepository,
  categoryRepo: CategoryRepository,
): Promise<Budget> {
  const validId = BudgetIdParamSchema.parse(id);
  const parsedInput = UpdateBudgetSchema.parse(input);
  const normalizedInput: UpdateBudgetInput = {
    ...parsedInput,
    ...(parsedInput.currency !== undefined
      ? { currency: normalizeCurrency(parsedInput.currency) }
      : {}),
  };

  const existingBudget = await budgetRepo.findById(validId);
  if (!existingBudget) {
    throw new NotFoundError(`Presupuesto con ID '${validId}' no encontrado.`);
  }

  const targetCategoryId = normalizedInput.categoryId ?? existingBudget.categoryId;
  const targetYearMonth = normalizedInput.yearMonth ?? existingBudget.yearMonth;
  const targetCurrency = normalizeCurrency(normalizedInput.currency ?? existingBudget.currency);

  if (
    normalizedInput.categoryId !== undefined &&
    normalizedInput.categoryId !== existingBudget.categoryId
  ) {
    const category = await categoryRepo.findById(normalizedInput.categoryId);
    if (!category) {
      throw new NotFoundError(`Categoría con ID '${normalizedInput.categoryId}' no encontrada.`);
    }
  }

  if (
    normalizedInput.categoryId !== undefined ||
    normalizedInput.yearMonth !== undefined ||
    normalizedInput.currency !== undefined
  ) {
    const conflict = await budgetRepo.findByCategoryMonthCurrency(
      targetCategoryId,
      targetYearMonth,
      targetCurrency,
    );
    if (conflict && conflict.id !== validId) {
      throw new ConflictError(
        `Ya existe otro presupuesto para la categoría en el periodo ${targetYearMonth} (${targetCurrency}).`,
      );
    }
  }

  let updated: Budget | null;
  try {
    updated = await budgetRepo.update(validId, normalizedInput);
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new ConflictError(
        `Ya existe otro presupuesto para la categoría en el periodo ${targetYearMonth} (${targetCurrency}).`,
      );
    }
    throw error;
  }

  if (!updated) {
    throw new NotFoundError(`Presupuesto con ID '${validId}' no encontrado.`);
  }

  return updated;
}

export async function deleteBudgetUseCase(
  id: unknown,
  budgetRepo: BudgetRepository
): Promise<void> {
  const validId = BudgetIdParamSchema.parse(id);

  const deleted = await budgetRepo.delete(validId);
  if (!deleted) {
    throw new NotFoundError(`Presupuesto con ID '${validId}' no encontrado.`);
  }
}
