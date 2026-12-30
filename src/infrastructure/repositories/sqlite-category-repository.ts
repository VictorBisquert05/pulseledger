import {
  CategoryRepository,
  CategoryFilters,
} from '../../application/ports/category-repository.js';
import {
  Category,
  CategorySchema,
  createCategory,
  CreateCategoryInput,
  normalizeCategoryName,
} from '../../domain/category.js';
import { AppDatabase, getDb } from '../db/client.js';
import { categories, SqliteCategorySelect } from '../db/schema.js';
import { eq, and } from 'drizzle-orm';

function toDomain(row: SqliteCategorySelect): Category {
  return CategorySchema.parse({
    id: row.id,
    name: row.name,
    normalizedName: row.normalizedName,
    kind: row.kind,
    color: row.color,
    createdAt: row.createdAt,
  });
}

export class SqliteCategoryRepository implements CategoryRepository {
  private readonly dbInstance: AppDatabase;

  constructor(dbInstance: AppDatabase = getDb()) {
    this.dbInstance = dbInstance;
  }

  async create(category: Category): Promise<Category> {
    const validated = CategorySchema.parse(category);

    await this.dbInstance.insert(categories).values({
      id: validated.id,
      name: validated.name,
      normalizedName: validated.normalizedName,
      kind: validated.kind,
      color: validated.color,
      createdAt: validated.createdAt,
    });

    return validated;
  }

  async findById(id: string): Promise<Category | null> {
    const rows = await this.dbInstance
      .select()
      .from(categories)
      .where(eq(categories.id, id))
      .limit(1);

    if (rows.length === 0) {
      return null;
    }

    return toDomain(rows[0]);
  }

  async findByNormalizedName(normalizedName: string): Promise<Category | null> {
    const normalized = normalizeCategoryName(normalizedName);
    const rows = await this.dbInstance
      .select()
      .from(categories)
      .where(eq(categories.normalizedName, normalized))
      .limit(1);

    if (rows.length === 0) {
      return null;
    }

    return toDomain(rows[0]);
  }

  async findAll(filters?: CategoryFilters): Promise<Category[]> {
    const conditions = [];

    if (filters?.kind) {
      conditions.push(eq(categories.kind, filters.kind));
    }

    const query =
      conditions.length > 0
        ? this.dbInstance.select().from(categories).where(and(...conditions))
        : this.dbInstance.select().from(categories);

    const rows = await query;
    return rows.map(toDomain);
  }

  async update(id: string, input: Partial<CreateCategoryInput>): Promise<Category | null> {
    const existing = await this.findById(id);
    if (!existing) {
      return null;
    }

    const updatedInput: CreateCategoryInput = {
      id: existing.id,
      name: input.name ?? existing.name,
      kind: input.kind !== undefined ? input.kind : existing.kind,
      color: input.color !== undefined ? input.color : existing.color,
      createdAt: existing.createdAt,
    };

    const validated = createCategory(updatedInput);

    await this.dbInstance
      .update(categories)
      .set({
        name: validated.name,
        normalizedName: validated.normalizedName,
        kind: validated.kind,
        color: validated.color,
      })
      .where(eq(categories.id, id));

    return validated;
  }

  async delete(id: string): Promise<boolean> {
    const existing = await this.findById(id);
    if (!existing) {
      return false;
    }

    await this.dbInstance.delete(categories).where(eq(categories.id, id));
    return true;
  }
}
