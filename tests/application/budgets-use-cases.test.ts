import { describe, it, expect, beforeEach } from 'vitest';
import {
  createBudgetUseCase,
  listBudgetsUseCase,
  getBudgetByIdUseCase,
  updateBudgetUseCase,
  deleteBudgetUseCase,
  createCategoryUseCase,
  ConflictError,
  NotFoundError,
} from '../../src/application/index.js';
import { CategoryRepository, CategoryFilters } from '../../src/application/ports/category-repository.js';
import { BudgetRepository, BudgetFilters } from '../../src/application/ports/budget-repository.js';
import { Category, CreateCategoryInput } from '../../src/domain/category.js';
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

  async update(id: string, input: Partial<CreateCategoryInput>): Promise<Category | null> {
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

describe('Budget Use Cases (Unit Tests)', () => {
  let categoryRepo: InMemoryCategoryRepository;
  let budgetRepo: InMemoryBudgetRepository;
  let defaultCategory: Category;

  beforeEach(async () => {
    categoryRepo = new InMemoryCategoryRepository();
    budgetRepo = new InMemoryBudgetRepository();
    defaultCategory = await createCategoryUseCase(
      { name: 'Alimentación', kind: 'expense', color: '#FF5733' },
      categoryRepo
    );
  });

  it('should create a budget successfully', async () => {
    const budget = await createBudgetUseCase(
      {
        categoryId: defaultCategory.id,
        yearMonth: '2026-03',
        amountCents: 50000,
        currency: 'EUR',
        warningThresholdPercent: 85,
      },
      budgetRepo,
      categoryRepo
    );

    expect(budget.id).toBeDefined();
    expect(budget.categoryId).toBe(defaultCategory.id);
    expect(budget.yearMonth).toBe('2026-03');
    expect(budget.amountCents).toBe(50000);
    expect(budget.currency).toBe('EUR');
    expect(budget.warningThresholdPercent).toBe(85);
  });

  it('should throw NotFoundError when creating budget with non-existent categoryId', async () => {
    const nonExistentId = '00000000-0000-0000-0000-000000000000';
    await expect(
      createBudgetUseCase(
        {
          categoryId: nonExistentId,
          yearMonth: '2026-03',
          amountCents: 50000,
          currency: 'EUR',
        },
        budgetRepo,
        categoryRepo
      )
    ).rejects.toThrow(NotFoundError);
  });

  it('should throw ConflictError when creating duplicate budget for same category, yearMonth and currency', async () => {
    const input = {
      categoryId: defaultCategory.id,
      yearMonth: '2026-03',
      amountCents: 50000,
      currency: 'EUR',
    };

    await createBudgetUseCase(input, budgetRepo, categoryRepo);

    await expect(
      createBudgetUseCase(input, budgetRepo, categoryRepo)
    ).rejects.toThrow(ConflictError);
  });

  it('should list budgets with filters (categoryId, yearMonth, currency)', async () => {
    const c2 = await createCategoryUseCase(
      { name: 'Transporte', kind: 'expense', color: '#3357FF' },
      categoryRepo
    );

    await createBudgetUseCase(
      {
        categoryId: defaultCategory.id,
        yearMonth: '2026-03',
        amountCents: 50000,
        currency: 'EUR',
      },
      budgetRepo,
      categoryRepo
    );

    await createBudgetUseCase(
      {
        categoryId: c2.id,
        yearMonth: '2026-03',
        amountCents: 20000,
        currency: 'USD',
      },
      budgetRepo,
      categoryRepo
    );

    await createBudgetUseCase(
      {
        categoryId: defaultCategory.id,
        yearMonth: '2026-04',
        amountCents: 60000,
        currency: 'EUR',
      },
      budgetRepo,
      categoryRepo
    );

    const all = await listBudgetsUseCase({}, budgetRepo);
    expect(all).toHaveLength(3);

    const filteredByCategory = await listBudgetsUseCase({ categoryId: defaultCategory.id }, budgetRepo);
    expect(filteredByCategory).toHaveLength(2);

    const filteredByMonth = await listBudgetsUseCase({ yearMonth: '2026-03' }, budgetRepo);
    expect(filteredByMonth).toHaveLength(2);

    const filteredByCurrency = await listBudgetsUseCase({ currency: 'USD' }, budgetRepo);
    expect(filteredByCurrency).toHaveLength(1);
    expect(filteredByCurrency[0].currency).toBe('USD');
  });

  it('should get budget by id successfully or throw NotFoundError', async () => {
    const created = await createBudgetUseCase(
      {
        categoryId: defaultCategory.id,
        yearMonth: '2026-03',
        amountCents: 30000,
        currency: 'EUR',
      },
      budgetRepo,
      categoryRepo
    );

    const found = await getBudgetByIdUseCase(created.id, budgetRepo);
    expect(found.id).toBe(created.id);

    await expect(
      getBudgetByIdUseCase('00000000-0000-0000-0000-000000000000', budgetRepo)
    ).rejects.toThrow(NotFoundError);
  });

  it('should update budget successfully with conflict and category validation', async () => {
    const c2 = await createCategoryUseCase(
      { name: 'Ocio', kind: 'expense', color: '#33FF57' },
      categoryRepo
    );

    const b1 = await createBudgetUseCase(
      {
        categoryId: defaultCategory.id,
        yearMonth: '2026-03',
        amountCents: 50000,
        currency: 'EUR',
      },
      budgetRepo,
      categoryRepo
    );

    const b2 = await createBudgetUseCase(
      {
        categoryId: c2.id,
        yearMonth: '2026-03',
        amountCents: 40000,
        currency: 'EUR',
      },
      budgetRepo,
      categoryRepo
    );

    // Conflict test: updating b2 to have same categoryId, yearMonth, currency as b1
    await expect(
      updateBudgetUseCase(
        b2.id,
        { categoryId: defaultCategory.id, yearMonth: '2026-03', currency: 'EUR' },
        budgetRepo,
        categoryRepo
      )
    ).rejects.toThrow(ConflictError);

    // Non-existent category validation on update
    await expect(
      updateBudgetUseCase(
        b1.id,
        { categoryId: '00000000-0000-0000-0000-000000000000' },
        budgetRepo,
        categoryRepo
      )
    ).rejects.toThrow(NotFoundError);

    // Successful update
    const updated = await updateBudgetUseCase(
      b1.id,
      { amountCents: 55000, warningThresholdPercent: 90 },
      budgetRepo,
      categoryRepo
    );
    expect(updated.amountCents).toBe(55000);
    expect(updated.warningThresholdPercent).toBe(90);
  });

  it('should throw NotFoundError when updating non-existent budget', async () => {
    await expect(
      updateBudgetUseCase(
        '00000000-0000-0000-0000-000000000000',
        { amountCents: 10000 },
        budgetRepo,
        categoryRepo
      )
    ).rejects.toThrow(NotFoundError);
  });

  it('should delete budget successfully or throw NotFoundError', async () => {
    const created = await createBudgetUseCase(
      {
        categoryId: defaultCategory.id,
        yearMonth: '2026-03',
        amountCents: 20000,
        currency: 'EUR',
      },
      budgetRepo,
      categoryRepo
    );

    await deleteBudgetUseCase(created.id, budgetRepo);

    await expect(
      getBudgetByIdUseCase(created.id, budgetRepo)
    ).rejects.toThrow(NotFoundError);

    await expect(
      deleteBudgetUseCase('00000000-0000-0000-0000-000000000000', budgetRepo)
    ).rejects.toThrow(NotFoundError);
  });
});
