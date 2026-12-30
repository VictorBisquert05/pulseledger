import { z } from 'zod';
import {
  CategoryKindSchema,
  CreateCategorySchema,
  createCategory,
  Category,
  normalizeCategoryName,
} from '../../domain/category.js';
import { ConflictError, NotFoundError } from '../errors.js';
import { CategoryFilters, CategoryRepository } from '../ports/category-repository.js';
import { BudgetRepository } from '../ports/budget-repository.js';


export const CategoryIdParamSchema = z.string().uuid({
  message: 'El ID de la categoría debe ser un UUID v4 válido.',
});

export const UpdateCategorySchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, 'El nombre no puede estar vacío.')
      .max(60, 'El nombre no puede superar los 60 caracteres.')
      .optional(),
    kind: CategoryKindSchema.optional(),
    color: z
      .string()
      .trim()
      .regex(/^#[0-9A-Fa-f]{6}$/, {
        message: 'El color debe ser un código hexadecimal válido de 6 caracteres (ej. #FF5733).',
      })
      .nullable()
      .optional(),
  })
  .superRefine((data, ctx) => {
    if (Object.keys(data).length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'El cuerpo de la actualización no puede estar vacío.',
      });
    }
  });

export const CategoryFiltersQuerySchema = z.object({
  kind: CategoryKindSchema.optional(),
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

export async function createCategoryUseCase(
  input: unknown,
  categoryRepo: CategoryRepository,
): Promise<Category> {
  const parsedInput = CreateCategorySchema.parse(input);
  const normalized = normalizeCategoryName(parsedInput.name);

  const existing = await categoryRepo.findByNormalizedName(normalized);
  if (existing) {
    throw new ConflictError(`Ya existe una categoría con el nombre '${parsedInput.name}'.`);
  }

  const category = createCategory(parsedInput);

  try {
    return await categoryRepo.create(category);
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new ConflictError(`Ya existe una categoría con el nombre '${parsedInput.name}'.`);
    }
    throw error;
  }
}

export async function listCategoriesUseCase(
  filters: unknown,
  categoryRepo: CategoryRepository
): Promise<Category[]> {
  const parsedFilters: CategoryFilters = CategoryFiltersQuerySchema.parse(filters ?? {});
  return categoryRepo.findAll(parsedFilters);
}

export async function getCategoryByIdUseCase(
  id: unknown,
  categoryRepo: CategoryRepository
): Promise<Category> {
  const validId = CategoryIdParamSchema.parse(id);
  const category = await categoryRepo.findById(validId);
  if (!category) {
    throw new NotFoundError(`Categoría con ID '${validId}' no encontrada.`);
  }
  return category;
}

export async function updateCategoryUseCase(
  id: unknown,
  input: unknown,
  categoryRepo: CategoryRepository,
): Promise<Category> {
  const validId = CategoryIdParamSchema.parse(id);
  const parsedInput = UpdateCategorySchema.parse(input);

  const existing = await categoryRepo.findById(validId);
  if (!existing) {
    throw new NotFoundError(`Categoría con ID '${validId}' no encontrada.`);
  }

  if (parsedInput.name !== undefined) {
    const normalized = normalizeCategoryName(parsedInput.name);
    const conflict = await categoryRepo.findByNormalizedName(normalized);
    if (conflict && conflict.id !== validId) {
      throw new ConflictError(`Ya existe otra categoría con el nombre '${parsedInput.name}'.`);
    }
  }

  let updated: Category | null;
  try {
    updated = await categoryRepo.update(validId, parsedInput);
  } catch (error) {
    if (parsedInput.name !== undefined && isUniqueConstraintError(error)) {
      throw new ConflictError(`Ya existe otra categoría con el nombre '${parsedInput.name}'.`);
    }
    throw error;
  }

  if (!updated) {
    throw new NotFoundError(`Categoría con ID '${validId}' no encontrada.`);
  }

  return updated;
}

export async function deleteCategoryUseCase(
  id: unknown,
  categoryRepo: CategoryRepository,
  budgetRepo: BudgetRepository
): Promise<void> {
  const validId = CategoryIdParamSchema.parse(id);

  const existing = await categoryRepo.findById(validId);
  if (!existing) {
    throw new NotFoundError(`Categoría con ID '${validId}' no encontrada.`);
  }

  const hasBudgets = await budgetRepo.existsByCategoryId(validId);
  if (hasBudgets) {
    throw new ConflictError(
      `No se puede eliminar la categoría '${existing.name}' porque tiene presupuestos mensuales asociados.`
    );
  }

  const deleted = await categoryRepo.delete(validId);
  if (!deleted) {
    throw new NotFoundError(`Categoría con ID '${validId}' no encontrada.`);
  }
}

