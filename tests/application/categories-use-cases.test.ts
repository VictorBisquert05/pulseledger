import { describe, it, expect, beforeEach } from 'vitest';
import {
  createCategoryUseCase,
  listCategoriesUseCase,
  getCategoryByIdUseCase,
  updateCategoryUseCase,
  deleteCategoryUseCase,
  ConflictError,
  NotFoundError,
} from '../../src/application/index.js';
import { CategoryRepository, CategoryFilters } from '../../src/application/ports/category-repository.js';
import { BudgetRepository, BudgetFilters } from '../../src/application/ports/budget-repository.js';
import { Category } from '../../src/domain/category.js';
import { Budget, UpdateBudgetInput } from '../../src/domain/budget.js';

class InMemoryCategoryRepository implements CategoryRepository {
  private categories: Map<string, Category> = new Map();

  async create(category: Category): Promise<Category> {
    this.categories.set(category.id, category);
    return category;
  }

  async findById(id: string): Promise<Category | null> {
    return this.categories.get(id) ?? null;
  }

  async findByNormalizedName(normalizedName: string): Promise<Category | null> {
    for (const cat of this.categories.values()) {
      if (cat.normalizedName === normalizedName) {
        return cat;
      }
    }
    return null;
  }

  async findAll(filters?: CategoryFilters): Promise<Category[]> {
    let result = Array.from(this.categories.values());
    if (filters?.kind) {
      result = result.filter((c) => c.kind === filters.kind);
    }
    return result;
  }

  async update(id: string, input: Partial<Category>): Promise<Category | null> {
    const existing = this.categories.get(id);
    if (!existing) return null;
    const updated: Category = {
      ...existing,
      ...input,
      name: input.name ?? existing.name,
      normalizedName: input.name ? input.name.trim().replace(/\s+/g, ' ').toLowerCase() : existing.normalizedName,
    };
    this.categories.set(id, updated);
    return updated;
  }

  async delete(id: string): Promise<boolean> {
    return this.categories.delete(id);
  }
}

class InMemoryBudgetRepository implements BudgetRepository {
  private budgets: Map<string, Budget> = new Map();

  async create(budget: Budget): Promise<Budget> {
    this.budgets.set(budget.id, budget);
    return budget;
  }

  async findById(id: string): Promise<Budget | null> {
    return this.budgets.get(id) ?? null;
  }

  async findByCategoryMonthCurrency(categoryId: string, yearMonth: string, currency: string): Promise<Budget | null> {
    for (const b of this.budgets.values()) {
      if (b.categoryId === categoryId && b.yearMonth === yearMonth && b.currency === currency) {
        return b;
      }
    }
    return null;
  }

  async findAll(filters?: BudgetFilters): Promise<Budget[]> {
    let result = Array.from(this.budgets.values());
    if (filters?.categoryId) {
      result = result.filter((b) => b.categoryId === filters.categoryId);
    }
    if (filters?.yearMonth) {
      result = result.filter((b) => b.yearMonth === filters.yearMonth);
    }
    if (filters?.currency) {
      result = result.filter((b) => b.currency === filters.currency);
    }
    return result;
  }

  async update(id: string, input: UpdateBudgetInput): Promise<Budget | null> {
    const existing = this.budgets.get(id);
    if (!existing) return null;
    const updated: Budget = {
      ...existing,
      ...input,
    };
    this.budgets.set(id, updated);
    return updated;
  }

  async delete(id: string): Promise<boolean> {
    return this.budgets.delete(id);
  }

  async existsByCategoryId(categoryId: string): Promise<boolean> {
    for (const b of this.budgets.values()) {
      if (b.categoryId === categoryId) return true;
    }
    return false;
  }
}

describe('Category Use Cases (Unit Tests)', () => {
  let categoryRepo: InMemoryCategoryRepository;
  let budgetRepo: InMemoryBudgetRepository;

  beforeEach(() => {
    categoryRepo = new InMemoryCategoryRepository();
    budgetRepo = new InMemoryBudgetRepository();
  });

  it('should create a category successfully', async () => {
    const category = await createCategoryUseCase({
      name: 'Alimentación',
      kind: 'expense',
      color: '#FF5733',
    }, categoryRepo);

    expect(category.id).toBeDefined();
    expect(category.name).toBe('Alimentación');
    expect(category.normalizedName).toBe('alimentación');
    expect(category.kind).toBe('expense');
    expect(category.color).toBe('#FF5733');
  });

  it('should throw ConflictError when creating category with duplicate name', async () => {
    await createCategoryUseCase({ name: 'Comida', kind: 'expense' }, categoryRepo);

    await expect(
      createCategoryUseCase({ name: '  COMIDA  ', kind: 'expense' }, categoryRepo)
    ).rejects.toThrow(ConflictError);
  });

  it('should list categories with kind filter', async () => {
    await createCategoryUseCase({ name: 'Comida', kind: 'expense' }, categoryRepo);
    await createCategoryUseCase({ name: 'Salario', kind: 'income' }, categoryRepo);

    const expenses = await listCategoriesUseCase({ kind: 'expense' }, categoryRepo);
    expect(expenses).toHaveLength(1);
    expect(expenses[0].name).toBe('Comida');

    const all = await listCategoriesUseCase({}, categoryRepo);
    expect(all).toHaveLength(2);
  });

  it('should get category by id successfully or throw NotFoundError', async () => {
    const created = await createCategoryUseCase({ name: 'Transporte', kind: 'expense' }, categoryRepo);

    const found = await getCategoryByIdUseCase(created.id, categoryRepo);
    expect(found.id).toBe(created.id);

    await expect(
      getCategoryByIdUseCase('00000000-0000-0000-0000-000000000000', categoryRepo)
    ).rejects.toThrow(NotFoundError);
  });

  it('should update category successfully with duplicate name check', async () => {
    await createCategoryUseCase({ name: 'Casa', kind: 'expense' }, categoryRepo);
    const c2 = await createCategoryUseCase({ name: 'Ocio', kind: 'expense' }, categoryRepo);

    await expect(
      updateCategoryUseCase(c2.id, { name: 'Casa' }, categoryRepo)
    ).rejects.toThrow(ConflictError);

    const updatedSame = await updateCategoryUseCase(c2.id, { name: '  OCIO  ' }, categoryRepo);
    expect(updatedSame.name).toBe('OCIO');
    expect(updatedSame.normalizedName).toBe('ocio');

    const updatedNew = await updateCategoryUseCase(c2.id, { name: 'Entretenimiento', color: '#112233' }, categoryRepo);
    expect(updatedNew.name).toBe('Entretenimiento');
    expect(updatedNew.normalizedName).toBe('entretenimiento');
    expect(updatedNew.color).toBe('#112233');
  });

  it('should throw NotFoundError when updating non-existent category', async () => {
    await expect(
      updateCategoryUseCase('00000000-0000-0000-0000-000000000000', { name: 'Nueva' }, categoryRepo)
    ).rejects.toThrow(NotFoundError);
  });

  it('should delete category successfully when no budgets exist', async () => {
    const created = await createCategoryUseCase({ name: 'Suscripciones', kind: 'expense' }, categoryRepo);

    await deleteCategoryUseCase(created.id, categoryRepo, budgetRepo);

    const found = await categoryRepo.findById(created.id);
    expect(found).toBeNull();
  });

  it('should throw ConflictError when deleting category with associated budgets', async () => {
    const category = await createCategoryUseCase({ name: 'Tecnología', kind: 'expense' }, categoryRepo);

    await budgetRepo.create({
      id: crypto.randomUUID(),
      categoryId: category.id,
      yearMonth: '2026-03',
      amountCents: 50000,
      currency: 'EUR',
      warningThresholdPercent: 80,
      createdAt: new Date().toISOString(),
    });

    await expect(
      deleteCategoryUseCase(category.id, categoryRepo, budgetRepo)
    ).rejects.toThrow(ConflictError);
  });

  it('should throw NotFoundError when deleting non-existent category', async () => {
    await expect(
      deleteCategoryUseCase('00000000-0000-0000-0000-000000000000', categoryRepo, budgetRepo)
    ).rejects.toThrow(NotFoundError);
  });
});
