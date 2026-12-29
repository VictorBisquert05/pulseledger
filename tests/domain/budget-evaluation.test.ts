import { describe, expect, it } from 'vitest';
import { createBudget } from '../../src/domain/budget.js';
import { evaluateBudget, evaluateMonthlyBudgets } from '../../src/domain/budget-evaluation.js';
import { createCategory } from '../../src/domain/category.js';
import { createTransaction } from '../../src/domain/transaction.js';

describe('Budget Evaluation & Alarms Rules', () => {
  const category = createCategory({
    id: '9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d',
    name: '  Alimentación  ',
  });

  const budget = createBudget({
    id: '8b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d',
    categoryId: category.id,
    yearMonth: '2026-04',
    amountCents: 100000,
    currency: 'EUR',
    warningThresholdPercent: 80,
  });

  it('evalúa un mes sin gastos correctamente (status ok)', () => {
    const evaluation = evaluateBudget(budget, category, []);

    expect(evaluation.spentCents).toBe(0);
    expect(evaluation.remainingCents).toBe(100000);
    expect(evaluation.overspentCents).toBe(0);
    expect(evaluation.usagePercent).toBe(0);
    expect(evaluation.alertStatus).toBe('ok');
    expect(evaluation.isThresholdReached).toBe(false);
    expect(evaluation.isOverBudget).toBe(false);
  });

  it('respeta la frontera exacta 79.99% (ok) y 80.00% (warning) sin falsos positivos de coma flotante', () => {
    const txOk = createTransaction({
      type: 'expense',
      amountCents: 79990,
      currency: 'EUR',
      description: 'Compra cercana',
      category: 'Alimentación',
      occurredAt: '2026-04-10',
    });

    const evalOk = evaluateBudget(budget, category, [txOk]);
    expect(evalOk.usagePercent).toBe(79.99);
    expect(evalOk.alertStatus).toBe('ok');

    const txWarning = createTransaction({
      type: 'expense',
      amountCents: 80000,
      currency: 'EUR',
      description: 'Compra justa en umbral',
      category: 'Alimentación',
      occurredAt: '2026-04-10',
    });

    const evalWarning = evaluateBudget(budget, category, [txWarning]);
    expect(evalWarning.usagePercent).toBe(80.0);
    expect(evalWarning.alertStatus).toBe('warning');
    expect(evalWarning.isThresholdReached).toBe(true);
    expect(evalWarning.isOverBudget).toBe(false);
  });

  it('maneja el 100.00% (exceeded, isOverBudget false) y superación > 100% (isOverBudget true)', () => {
    const txExact = createTransaction({
      type: 'expense',
      amountCents: 100000,
      currency: 'EUR',
      description: 'Gasto exacto',
      category: 'Alimentación',
      occurredAt: '2026-04-15',
    });

    const evalExact = evaluateBudget(budget, category, [txExact]);
    expect(evalExact.spentCents).toBe(100000);
    expect(evalExact.remainingCents).toBe(0);
    expect(evalExact.overspentCents).toBe(0);
    expect(evalExact.usagePercent).toBe(100);
    expect(evalExact.alertStatus).toBe('exceeded');
    expect(evalExact.isOverBudget).toBe(false);

    const txOver = createTransaction({
      type: 'expense',
      amountCents: 125000,
      currency: 'EUR',
      description: 'Gasto excesivo',
      category: 'Alimentación',
      occurredAt: '2026-04-20',
    });

    const evalOver = evaluateBudget(budget, category, [txOver]);
    expect(evalOver.spentCents).toBe(125000);
    expect(evalOver.remainingCents).toBe(-25000);
    expect(evalOver.overspentCents).toBe(25000);
    expect(evalOver.usagePercent).toBe(125);
    expect(evalOver.alertStatus).toBe('exceeded');
    expect(evalOver.isOverBudget).toBe(true);
  });

  it('excluye ingresos, transacciones de otros meses y transacciones de otras categorías', () => {
    const txIncome = createTransaction({
      type: 'income',
      amountCents: 500000,
      currency: 'EUR',
      description: 'Ingreso',
      category: 'Alimentación',
      occurredAt: '2026-04-05',
    });

    const txOtherMonth = createTransaction({
      type: 'expense',
      amountCents: 50000,
      currency: 'EUR',
      description: 'Marzo',
      category: 'Alimentación',
      occurredAt: '2026-03-20',
    });

    const txOtherCategory = createTransaction({
      type: 'expense',
      amountCents: 40000,
      currency: 'EUR',
      description: 'Ocio',
      category: 'Ocio',
      occurredAt: '2026-04-10',
    });

    const evaluation = evaluateBudget(budget, category, [txIncome, txOtherMonth, txOtherCategory]);

    expect(evaluation.spentCents).toBe(0);
    expect(evaluation.alertStatus).toBe('ok');
  });

  it('lanza un error de conflicto de divisa si se evalúa un presupuesto con transacciones en otra moneda', () => {
    const txUsd = createTransaction({
      type: 'expense',
      amountCents: 10000,
      currency: 'USD',
      description: 'Gasto en USD',
      category: 'Alimentación',
      occurredAt: '2026-04-10',
    });

    expect(() => evaluateBudget(budget, category, [txUsd])).toThrow(/Conflicto de divisa/);
  });

  it('evaluateMonthlyBudgets agrupa, cuenta y ordena las alertas por criticidad y porcentaje', () => {
    const catOcio = createCategory({
      id: '7a1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d',
      name: 'Ocio',
    });

    const budgetOcio = createBudget({
      id: '6b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d',
      categoryId: catOcio.id,
      yearMonth: '2026-04',
      amountCents: 50000,
      currency: 'EUR',
      warningThresholdPercent: 80,
    });

    const txAlimentacion = createTransaction({
      type: 'expense',
      amountCents: 110000,
      currency: 'EUR',
      description: 'Supermercado grande',
      category: 'Alimentación',
      occurredAt: '2026-04-02',
    });

    const txOcio = createTransaction({
      type: 'expense',
      amountCents: 45000,
      currency: 'EUR',
      description: 'Cena',
      category: 'Ocio',
      occurredAt: '2026-04-03',
    });

    const report = evaluateMonthlyBudgets(
      [budget, budgetOcio],
      [category, catOcio],
      [txAlimentacion, txOcio],
      '2026-04',
      'EUR',
    );

    expect(report.budgetsCount).toBe(2);
    expect(report.exceededCount).toBe(1);
    expect(report.warningCount).toBe(1);
    expect(report.totalBudgetedCents).toBe(150000);
    expect(report.totalSpentCents).toBe(155000);
    expect(report.alerts.length).toBe(2);
    expect(report.alerts[0]?.budget.id).toBe(budget.id);
    expect(report.alerts[1]?.budget.id).toBe(budgetOcio.id);
  });

  it('evaluateMonthlyBudgets filtra por divisa de cada presupuesto para evitar falsos conflictos con transacciones multidiaria/multidivisa', () => {
    const catUsd = createCategory({
      name: 'Viajes USD',
    });

    const budgetUsd = createBudget({
      categoryId: catUsd.id,
      yearMonth: '2026-04',
      amountCents: 50000,
      currency: 'USD',
    });

    const txEur = createTransaction({
      type: 'expense',
      amountCents: 10000,
      currency: 'EUR',
      description: 'Gasto EUR',
      category: 'Alimentación',
      occurredAt: '2026-04-10',
    });

    const txUsd = createTransaction({
      type: 'expense',
      amountCents: 20000,
      currency: 'USD',
      description: 'Hotel USD',
      category: 'Viajes USD',
      occurredAt: '2026-04-10',
    });

    const reportEur = evaluateMonthlyBudgets(
      [budget, budgetUsd],
      [category, catUsd],
      [txEur, txUsd],
      '2026-04',
      'EUR',
    );

    expect(reportEur.budgetsCount).toBe(1);
    expect(reportEur.totalSpentCents).toBe(10000);
  });
});