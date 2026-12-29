import { describe, expect, it } from 'vitest';
import {
  BudgetAlertStatusSchema,
  BudgetSchema,
  createBudget,
  UpdateBudgetSchema,
} from '../../src/domain/budget.js';

describe('BudgetAlertStatusSchema', () => {
  it('valida los estados de alerta permitidos', () => {
    expect(BudgetAlertStatusSchema.parse('ok')).toBe('ok');
    expect(BudgetAlertStatusSchema.parse('warning')).toBe('warning');
    expect(BudgetAlertStatusSchema.parse('exceeded')).toBe('exceeded');
    expect(() => BudgetAlertStatusSchema.parse('danger')).toThrow();
  });
});

describe('BudgetSchema & CreateBudgetSchema', () => {
  const validCategoryId = '9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d';

  it('valida límites de warningThresholdPercent (1, 80, 99, rechazo de 0, 100, no enteros)', () => {
    const base = {
      id: '8b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d',
      categoryId: validCategoryId,
      yearMonth: '2026-03',
      amountCents: 50000,
      currency: 'EUR',
      createdAt: new Date().toISOString(),
    };

    expect(BudgetSchema.parse({ ...base, warningThresholdPercent: 1 }).warningThresholdPercent).toBe(1);
    expect(BudgetSchema.parse({ ...base, warningThresholdPercent: 80 }).warningThresholdPercent).toBe(80);
    expect(BudgetSchema.parse({ ...base, warningThresholdPercent: 99 }).warningThresholdPercent).toBe(99);

    expect(() => BudgetSchema.parse({ ...base, warningThresholdPercent: 0 })).toThrow();
    expect(() => BudgetSchema.parse({ ...base, warningThresholdPercent: 100 })).toThrow();
    expect(() => BudgetSchema.parse({ ...base, warningThresholdPercent: 50.5 })).toThrow();
  });

  it('valida formato yearMonth YYYY-MM', () => {
    const base = {
      id: '8b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d',
      categoryId: validCategoryId,
      amountCents: 50000,
      currency: 'EUR',
      warningThresholdPercent: 80,
      createdAt: new Date().toISOString(),
    };

    expect(BudgetSchema.parse({ ...base, yearMonth: '2026-01' }).yearMonth).toBe('2026-01');
    expect(BudgetSchema.parse({ ...base, yearMonth: '2026-12' }).yearMonth).toBe('2026-12');

    expect(() => BudgetSchema.parse({ ...base, yearMonth: '2026-13' })).toThrow();
    expect(() => BudgetSchema.parse({ ...base, yearMonth: '2026/01' })).toThrow();
    expect(() => BudgetSchema.parse({ ...base, yearMonth: '26-01' })).toThrow();
  });

  it('valida moneda ISO 4217 de 3 letras en mayúsculas', () => {
    const base = {
      id: '8b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d',
      categoryId: validCategoryId,
      yearMonth: '2026-04',
      amountCents: 10000,
      warningThresholdPercent: 80,
      createdAt: new Date().toISOString(),
    };

    expect(BudgetSchema.parse({ ...base, currency: 'USD' }).currency).toBe('USD');
    expect(() => BudgetSchema.parse({ ...base, currency: 'US' })).toThrow();
    expect(() => BudgetSchema.parse({ ...base, currency: 'USDT' })).toThrow();
  });
});

describe('createBudget factory', () => {
  const validCategoryId = '9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d';

  it('crea un presupuesto con valores por defecto (warningThresholdPercent 80, id y createdAt autogenerados)', () => {
    const budget = createBudget({
      categoryId: validCategoryId,
      yearMonth: '2026-05',
      amountCents: 150000,
      currency: 'EUR',
    });

    expect(budget.categoryId).toBe(validCategoryId);
    expect(budget.yearMonth).toBe('2026-05');
    expect(budget.amountCents).toBe(150000);
    expect(budget.currency).toBe('EUR');
    expect(budget.warningThresholdPercent).toBe(80);
    expect(budget.id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
    );
    expect(new Date(budget.createdAt).toString()).not.toBe('Invalid Date');
  });

  it('permite especificar threshold, id y createdAt personalizados', () => {
    const customId = '8b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d';
    const customDate = '2026-01-01T00:00:00.000Z';

    const budget = createBudget({
      id: customId,
      categoryId: validCategoryId,
      yearMonth: '2026-06',
      amountCents: 20000,
      currency: 'GBP',
      warningThresholdPercent: 75,
      createdAt: customDate,
    });

    expect(budget.id).toBe(customId);
    expect(budget.warningThresholdPercent).toBe(75);
    expect(budget.currency).toBe('GBP');
    expect(budget.createdAt).toBe(customDate);
  });

  it('falla si amountCents no es positivo', () => {
    expect(() =>
      createBudget({
        categoryId: validCategoryId,
        yearMonth: '2026-05',
        amountCents: 0,
        currency: 'EUR',
      })
    ).toThrow();
  });
});

describe('UpdateBudgetSchema', () => {
  it('falla si el objeto de actualización está vacío', () => {
    expect(() => UpdateBudgetSchema.parse({})).toThrow();
  });

  it('permite actualizar parcialmente campos válidos', () => {
    const parsed = UpdateBudgetSchema.parse({ amountCents: 80000, warningThresholdPercent: 90 });
    expect(parsed.amountCents).toBe(80000);
    expect(parsed.warningThresholdPercent).toBe(90);
  });
});
