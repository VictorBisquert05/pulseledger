import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createTestDatabase, TestDatabaseContext } from './db-helper.js';
import { SqliteBudgetRepository } from '../../src/infrastructure/repositories/sqlite-budget-repository.js';
import { SqliteCategoryRepository } from '../../src/infrastructure/repositories/sqlite-category-repository.js';
import { createBudget } from '../../src/domain/budget.js';
import { createCategory } from '../../src/domain/category.js';

describe('SqliteBudgetRepository (Integration)', () => {
  let context: TestDatabaseContext;
  let budgetRepository: SqliteBudgetRepository;
  let categoryRepository: SqliteCategoryRepository;
  let categoryId: string;

  beforeEach(async () => {
    context = createTestDatabase();
    budgetRepository = new SqliteBudgetRepository(context.db);
    categoryRepository = new SqliteCategoryRepository(context.db);

    const cat = createCategory({
      name: 'Comida',
      kind: 'expense',
    });
    await categoryRepository.create(cat);
    categoryId = cat.id;
  });

  afterEach(() => {
    context.cleanup();
  });

  it('should create and find a budget by id', async () => {
    const budget = createBudget({
      categoryId,
      yearMonth: '2026-03',
      amountCents: 50000,
      currency: 'EUR',
      warningThresholdPercent: 80,
    });

    const created = await budgetRepository.create(budget);
    expect(created).toEqual(budget);

    const found = await budgetRepository.findById(budget.id);
    expect(found).toEqual(budget);
  });

  it('should return null when budget id is not found', async () => {
    const found = await budgetRepository.findById('00000000-0000-0000-0000-000000000000');
    expect(found).toBeNull();
  });

  it('should find budget by category, month and currency', async () => {
    const budget = createBudget({
      categoryId,
      yearMonth: '2026-03',
      amountCents: 30000,
      currency: 'USD',
    });

    await budgetRepository.create(budget);

    const found = await budgetRepository.findByCategoryMonthCurrency(categoryId, '2026-03', 'USD');
    expect(found).toEqual(budget);

    const notFound = await budgetRepository.findByCategoryMonthCurrency(categoryId, '2026-04', 'USD');
    expect(notFound).toBeNull();
  });

  it('should find all budgets with optional filters', async () => {
    const cat2 = createCategory({
      name: 'Transporte',
      kind: 'expense',
    });
    await categoryRepository.create(cat2);

    const b1 = createBudget({
      categoryId,
      yearMonth: '2026-03',
      amountCents: 50000,
      currency: 'EUR',
    });

    const b2 = createBudget({
      categoryId: cat2.id,
      yearMonth: '2026-03',
      amountCents: 20000,
      currency: 'EUR',
    });

    const b3 = createBudget({
      categoryId,
      yearMonth: '2026-04',
      amountCents: 60000,
      currency: 'USD',
    });

    await budgetRepository.create(b1);
    await budgetRepository.create(b2);
    await budgetRepository.create(b3);

    const all = await budgetRepository.findAll();
    expect(all).toHaveLength(3);

    const filteredByCategory = await budgetRepository.findAll({ categoryId });
    expect(filteredByCategory).toHaveLength(2);

    const filteredByMonth = await budgetRepository.findAll({ yearMonth: '2026-03' });
    expect(filteredByMonth).toHaveLength(2);

    const filteredByCurrency = await budgetRepository.findAll({ currency: 'USD' });
    expect(filteredByCurrency).toHaveLength(1);
    expect(filteredByCurrency[0].id).toBe(b3.id);
  });

  it('should update an existing budget', async () => {
    const budget = createBudget({
      categoryId,
      yearMonth: '2026-03',
      amountCents: 40000,
      currency: 'EUR',
      warningThresholdPercent: 75,
    });

    await budgetRepository.create(budget);

    const updated = await budgetRepository.update(budget.id, {
      amountCents: 45000,
      warningThresholdPercent: 90,
    });

    expect(updated).not.toBeNull();
    expect(updated?.amountCents).toBe(45000);
    expect(updated?.warningThresholdPercent).toBe(90);

    const found = await budgetRepository.findById(budget.id);
    expect(found?.amountCents).toBe(45000);
    expect(found?.warningThresholdPercent).toBe(90);
  });

  it('should return null when updating non-existent budget', async () => {
    const updated = await budgetRepository.update('00000000-0000-0000-0000-000000000000', {
      amountCents: 10000,
    });
    expect(updated).toBeNull();
  });

  it('should delete an existing budget', async () => {
    const budget = createBudget({
      categoryId,
      yearMonth: '2026-03',
      amountCents: 10000,
      currency: 'EUR',
    });

    await budgetRepository.create(budget);

    const deleted = await budgetRepository.delete(budget.id);
    expect(deleted).toBe(true);

    const found = await budgetRepository.findById(budget.id);
    expect(found).toBeNull();

    const deleteAgain = await budgetRepository.delete(budget.id);
    expect(deleteAgain).toBe(false);
  });

  it('should enforce uniqueness on (category_id, year_month, currency)', async () => {
    const b1 = createBudget({
      categoryId,
      yearMonth: '2026-03',
      amountCents: 10000,
      currency: 'EUR',
    });

    await budgetRepository.create(b1);

    const b2 = createBudget({
      categoryId,
      yearMonth: '2026-03',
      amountCents: 20000,
      currency: 'EUR',
    });

    await expect(budgetRepository.create(b2)).rejects.toThrow();
  });

  it('should check existsByCategoryId correctly', async () => {
    expect(await budgetRepository.existsByCategoryId(categoryId)).toBe(false);

    const budget = createBudget({
      categoryId,
      yearMonth: '2026-03',
      amountCents: 10000,
      currency: 'EUR',
    });
    await budgetRepository.create(budget);

    expect(await budgetRepository.existsByCategoryId(categoryId)).toBe(true);
  });

  it('should enforce ON DELETE RESTRICT from category', async () => {
    const budget = createBudget({
      categoryId,
      yearMonth: '2026-03',
      amountCents: 10000,
      currency: 'EUR',
    });
    await budgetRepository.create(budget);

    // Trying to delete the category while budget exists should fail due to foreign key restriction
    await expect(categoryRepository.delete(categoryId)).rejects.toThrow();
  });
});
