import { describe, it, expect, beforeEach } from 'vitest';
import {
  evaluateMonthlyBudgetsUseCase,
  createBudgetUseCase,
  createCategoryUseCase,
} from '../../src/application/index.js';
import { CategoryRepository, CategoryFilters } from '../../src/application/ports/category-repository.js';
import { BudgetRepository, BudgetFilters } from '../../src/application/ports/budget-repository.js';
import { TransactionRepository, TransactionFilters } from '../../src/application/ports/transaction-repository.js';
import { Category, CreateCategoryInput } from '../../src/domain/category.js';
import { Budget, UpdateBudgetInput } from '../../src/domain/budget.js';
import { Transaction, createTransaction } from '../../src/domain/transaction.js';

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
      if (cat.normalizedName === normalizedName) return cat;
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
      if (b.categoryId === categoryId && b.yearMonth === yearMonth && b.currency === currency) return b;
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
    const updated: Budget = { ...existing, ...input };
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
class InMemoryTransactionRepository implements TransactionRepository {
  private transactions: Map<string, Transaction> = new Map();

  async create(tx: Transaction): Promise<Transaction> {
    this.transactions.set(tx.id, tx);
    return tx;
  }

  async findById(id: string): Promise<Transaction | null> {
    return this.transactions.get(id) ?? null;
  }

  async findAll(filters?: TransactionFilters): Promise<Transaction[]> {
    let result = Array.from(this.transactions.values());
    if (filters?.type) {
      result = result.filter((t) => t.type === filters.type);
    }
    if (filters?.currency) {
      result = result.filter((t) => t.currency === filters.currency);
    }
    if (filters?.category) {
      result = result.filter((t) => t.category.trim().toLowerCase() === filters.category?.trim().toLowerCase());
    }
    return result;
  }

  async update(id: string, input: Partial<CreateTransactionInput>): Promise<Transaction | null> {
    const existing = this.transactions.get(id);
    if (!existing) return null;
    const updated: Transaction = { ...existing, ...input };
    this.transactions.set(id, updated);
    return updated;
  }

  async delete(id: string): Promise<boolean> {
    return this.transactions.delete(id);
  }
}


describe('Evaluate Monthly Budgets Use Case (Unit Tests)', () => {
  let categoryRepo: InMemoryCategoryRepository;
  let budgetRepo: InMemoryBudgetRepository;
  let transactionRepo: InMemoryTransactionRepository;

  beforeEach(() => {
    categoryRepo = new InMemoryCategoryRepository();
    budgetRepo = new InMemoryBudgetRepository();
    transactionRepo = new InMemoryTransactionRepository();
  });

  it('should evaluate monthly budgets successfully covering ok, warning, exceeded, unspent, and mixed currencies', async () => {
    const catFood = await createCategoryUseCase({ name: 'Alimentación', kind: 'expense', color: '#FF5733' }, categoryRepo);
    const catOcio = await createCategoryUseCase({ name: 'Ocio', kind: 'expense', color: '#33FF57' }, categoryRepo);
    const catUnspent = await createCategoryUseCase({ name: 'Transporte', kind: 'expense', color: '#3357FF' }, categoryRepo);
    await createCategoryUseCase({ name: 'Ahorro', kind: 'expense', color: '#00AAFF' }, categoryRepo);
    const catUsdOnly = await createCategoryUseCase({ name: 'Viajes USD', kind: 'expense', color: '#FFFF33' }, categoryRepo);

    await createBudgetUseCase({
      categoryId: catFood.id,
      yearMonth: '2026-03',
      amountCents: 10000,
      currency: 'EUR',
      warningThresholdPercent: 80,
    }, budgetRepo, categoryRepo);

    await createBudgetUseCase({
      categoryId: catOcio.id,
      yearMonth: '2026-03',
      amountCents: 10000,
      currency: 'EUR',
      warningThresholdPercent: 80,
    }, budgetRepo, categoryRepo);

    const catExceeded = await createCategoryUseCase({ name: 'Facturas', kind: 'expense', color: '#FF33FF' }, categoryRepo);
    await createBudgetUseCase({
      categoryId: catExceeded.id,
      yearMonth: '2026-03',
      amountCents: 10000,
      currency: 'EUR',
      warningThresholdPercent: 80,
    }, budgetRepo, categoryRepo);

    await createBudgetUseCase({
      categoryId: catUnspent.id,
      yearMonth: '2026-03',
      amountCents: 10000,
      currency: 'EUR',
      warningThresholdPercent: 80,
    }, budgetRepo, categoryRepo);

    await createBudgetUseCase({
      categoryId: catUsdOnly.id,
      yearMonth: '2026-03',
      amountCents: 50000,
      currency: 'USD',
      warningThresholdPercent: 80,
    }, budgetRepo, categoryRepo);

    const txFood = createTransaction({
      type: 'expense',
      amountCents: 5000,
      currency: 'EUR',
      category: 'Alimentación',
      description: 'Compra semanal',
      occurredAt: '2026-03-10',
    });

    const txOcio = createTransaction({
      type: 'expense',
      amountCents: 8500,
      currency: 'EUR',
      category: 'Ocio',
      description: 'Cine y cena',
      occurredAt: '2026-03-15',
    });

    const txExceeded = createTransaction({
      type: 'expense',
      amountCents: 12000,
      currency: 'EUR',
      category: 'Facturas',
      description: 'Electricidad y agua',
      occurredAt: '2026-03-20',
    });

    const txNoBudget = createTransaction({
      type: 'expense',
      amountCents: 3000,
      currency: 'EUR',
      category: 'Ahorro',
      description: 'Gasto sin presupuesto',
      occurredAt: '2026-03-21',
    });

    const txUsd = createTransaction({
      type: 'expense',
      amountCents: 45000,
      currency: 'USD',
      category: 'Viajes USD',
      description: 'Vuelo en dólares',
      occurredAt: '2026-03-22',
    });

    await transactionRepo.create(txFood);
    await transactionRepo.create(txOcio);
    await transactionRepo.create(txExceeded);
    await transactionRepo.create(txNoBudget);
    await transactionRepo.create(txUsd);

    const report = await evaluateMonthlyBudgetsUseCase(
      { yearMonth: '2026-03', currency: 'EUR' },
      budgetRepo,
      categoryRepo,
      transactionRepo
    );

    expect(report.yearMonth).toBe('2026-03');
    expect(report.currency).toBe('EUR');
    expect(report.budgetsCount).toBe(4);
    expect(report.warningCount).toBe(1);
    expect(report.exceededCount).toBe(1);
    expect(report.totalBudgetedCents).toBe(40000);
    expect(report.totalSpentCents).toBe(25500);

    const foodEval = report.items.find((i) => i.category.name === 'Alimentación');
    expect(foodEval?.alertStatus).toBe('ok');
    expect(foodEval?.spentCents).toBe(5000);

    const ocioEval = report.items.find((i) => i.category.name === 'Ocio');
    expect(ocioEval?.alertStatus).toBe('warning');
    expect(ocioEval?.spentCents).toBe(8500);

    const exceededEval = report.items.find((i) => i.category.name === 'Facturas');
    expect(exceededEval?.alertStatus).toBe('exceeded');
    expect(exceededEval?.spentCents).toBe(12000);

    const unspentEval = report.items.find((i) => i.category.name === 'Transporte');
    expect(unspentEval?.alertStatus).toBe('ok');
    expect(unspentEval?.spentCents).toBe(0);

    expect(report.items.some((i) => i.category.name === 'Ahorro')).toBe(false);
    expect(report.items.some((i) => i.category.name === 'Viajes USD')).toBe(false);
  });

  it('should throw error when query parameters are invalid', async () => {
    await expect(
      evaluateMonthlyBudgetsUseCase(
        { yearMonth: 'invalid-date', currency: 'EUR' },
        budgetRepo,
        categoryRepo,
        transactionRepo
      )
    ).rejects.toThrow();
  });
});
