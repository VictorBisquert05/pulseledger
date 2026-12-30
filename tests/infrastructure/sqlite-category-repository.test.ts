import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createTestDatabase, TestDatabaseContext } from './db-helper.js';
import { SqliteCategoryRepository } from '../../src/infrastructure/repositories/sqlite-category-repository.js';
import { createCategory } from '../../src/domain/category.js';

describe('SqliteCategoryRepository (Integration)', () => {
  let context: TestDatabaseContext;
  let repository: SqliteCategoryRepository;

  beforeEach(() => {
    context = createTestDatabase();
    repository = new SqliteCategoryRepository(context.db);
  });

  afterEach(() => {
    context.cleanup();
  });

  it('should create and find a category by id', async () => {
    const cat = createCategory({
      name: 'Alimentación',
      kind: 'expense',
      color: '#FF5733',
    });

    const created = await repository.create(cat);
    expect(created).toEqual(cat);

    const found = await repository.findById(cat.id);
    expect(found).toEqual(cat);
  });

  it('should return null when category id is not found', async () => {
    const found = await repository.findById('00000000-0000-0000-0000-000000000000');
    expect(found).toBeNull();
  });

  it('should find category by normalized name (with varying casing and spaces)', async () => {
    const cat = createCategory({
      name: '  Sueldo Principal  ',
      kind: 'income',
      color: '#00FF00',
    });

    await repository.create(cat);

    const foundByNormalized = await repository.findByNormalizedName('sueldo principal');
    expect(foundByNormalized).toEqual(cat);

    const foundByUnnormalized = await repository.findByNormalizedName('   SUELDO   PRINCIPAL   ');
    expect(foundByUnnormalized).toEqual(cat);
  });

  it('should return null when normalized name is not found', async () => {
    const found = await repository.findByNormalizedName('nonexistent');
    expect(found).toBeNull();
  });

  it('should find all categories with optional kind filter', async () => {
    const cat1 = createCategory({
      name: 'Comida',
      kind: 'expense',
    });

    const cat2 = createCategory({
      name: 'Nómina',
      kind: 'income',
    });

    const cat3 = createCategory({
      name: 'Inversiones',
      kind: 'both',
    });

    await repository.create(cat1);
    await repository.create(cat2);
    await repository.create(cat3);

    const all = await repository.findAll();
    expect(all).toHaveLength(3);

    const expensesOnly = await repository.findAll({ kind: 'expense' });
    expect(expensesOnly).toHaveLength(1);
    expect(expensesOnly[0].name).toBe('Comida');

    const incomesOnly = await repository.findAll({ kind: 'income' });
    expect(incomesOnly).toHaveLength(1);
    expect(incomesOnly[0].name).toBe('Nómina');

    const bothOnly = await repository.findAll({ kind: 'both' });
    expect(bothOnly).toHaveLength(1);
    expect(bothOnly[0].name).toBe('Inversiones');
  });

  it('should update an existing category and update its normalized name if name changes', async () => {
    const cat = createCategory({
      name: 'Transporte',
      kind: 'expense',
      color: '#123456',
    });

    await repository.create(cat);

    const updated = await repository.update(cat.id, {
      name: 'Transporte Público',
      color: '#654321',
    });

    expect(updated).not.toBeNull();
    expect(updated?.name).toBe('Transporte Público');
    expect(updated?.normalizedName).toBe('transporte público');
    expect(updated?.color).toBe('#654321');
    expect(updated?.kind).toBe('expense');

    const found = await repository.findById(cat.id);
    expect(found?.normalizedName).toBe('transporte público');
  });

  it('should return null when updating non-existent category', async () => {
    const updated = await repository.update('00000000-0000-0000-0000-000000000000', {
      name: 'Nuevo Nombre',
    });
    expect(updated).toBeNull();
  });

  it('should delete an existing category', async () => {
    const cat = createCategory({
      name: 'Ocio',
      kind: 'expense',
    });

    await repository.create(cat);

    const deleted = await repository.delete(cat.id);
    expect(deleted).toBe(true);

    const found = await repository.findById(cat.id);
    expect(found).toBeNull();

    const deleteAgain = await repository.delete(cat.id);
    expect(deleteAgain).toBe(false);
  });

  it('should enforce uniqueness on normalized_name at database level', async () => {
    const cat1 = createCategory({
      name: 'Restaurante',
      kind: 'expense',
    });

    await repository.create(cat1);

    const cat2 = createCategory({
      name: '   RESTAURANTE   ',
      kind: 'expense',
    });

    await expect(repository.create(cat2)).rejects.toThrow();
  });
});
