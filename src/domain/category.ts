import { z } from 'zod';

export const CategoryKindSchema = z.enum(['expense', 'income', 'both']);
export type CategoryKind = z.infer<typeof CategoryKindSchema>;

export const HexColorSchema = z
  .string()
  .trim()
  .regex(/^#[0-9A-Fa-f]{6}$/, {
    message: 'El color debe ser un código hexadecimal válido de 6 caracteres (ej. #FF5733).',
  });

/**
 * Normaliza el nombre de una categoría para comparaciones seguras de unicidad y matching.
 * Elimina espacios al inicio/final y colapsa secuencias de espacios intermedios a un solo espacio,
 * pasando todo a minúsculas.
 */
export function normalizeCategoryName(name: string): string {
  return name.trim().replace(/\s+/g, ' ').toLowerCase();
}

export const CategorySchema = z.object({
  id: z.string().uuid({ message: 'El ID debe ser un UUID v4 válido.' }),
  name: z
    .string()
    .trim()
    .min(1, 'El nombre no puede estar vacío.')
    .max(60, 'El nombre no puede superar los 60 caracteres.'),
  normalizedName: z
    .string()
    .trim()
    .min(1, 'El nombre normalizado no puede estar vacío.')
    .max(60, 'El nombre normalizado no puede superar los 60 caracteres.'),
  kind: CategoryKindSchema.default('expense'),
  color: HexColorSchema.nullable().default(null),
  createdAt: z.string().datetime({ message: 'createdAt debe ser una fecha ISO 8601 válida.' }),
});

export type Category = z.infer<typeof CategorySchema>;

export const CreateCategorySchema = z.object({
  id: z.string().uuid({ message: 'El ID debe ser un UUID v4 válido.' }).optional(),
  name: z
    .string()
    .trim()
    .min(1, 'El nombre no puede estar vacío.')
    .max(60, 'El nombre no puede superar los 60 caracteres.'),
  kind: CategoryKindSchema.optional(),
  color: HexColorSchema.nullable().optional(),
  createdAt: z
    .string()
    .datetime({ message: 'createdAt debe ser una fecha ISO 8601 válida.' })
    .optional(),
});

export type CreateCategoryInput = z.infer<typeof CreateCategorySchema>;

/**
 * Factoría pura para crear y validar una entidad Category.
 * Genera automáticamente `id` (UUID v4), `normalizedName`, asigna defaults
 * (`kind: 'expense'`, `color: null`) y `createdAt` en formato ISO 8601 si no se proveen.
 */
export function createCategory(input: CreateCategoryInput): Category {
  const parsedInput = CreateCategorySchema.parse(input);

  const rawCategory = {
    id: parsedInput.id ?? crypto.randomUUID(),
    name: parsedInput.name,
    normalizedName: normalizeCategoryName(parsedInput.name),
    kind: parsedInput.kind ?? 'expense',
    color: parsedInput.color ?? null,
    createdAt: parsedInput.createdAt ?? new Date().toISOString(),
  };

  return CategorySchema.parse(rawCategory);
}
