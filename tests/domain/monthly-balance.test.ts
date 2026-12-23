import { describe, expect, it } from 'vitest';
import {
  calculateMonthlyBalance,
  createTransaction,
} from '../../src/domain/index.js';

describe('Domain - Monthly Balance', () => {
  const baseTxParams = {
    currency: 'EUR',
    category: 'General',
  };

  it('debe calcular correctamente el balance para un mes con ingresos y gastos', () => {
    const transactions = [
      createTransaction({
        ...baseTxParams,
        type: 'income',
        amountCents: 300000, // 3000.00 EUR
        description: 'Salario',
        occurredAt: '2026-03-01',
      }),
      createTransaction({
        ...baseTxParams,
        type: 'expense',
        amountCents: 85050, // 850.50 EUR
        description: 'Alquiler',
        occurredAt: '2026-03-05',
      }),
      createTransaction({
        ...baseTxParams,
        type: 'expense',
        amountCents: 15025, // 150.25 EUR
        description: 'Supermercado',
        occurredAt: '2026-03-12',
      }),
      // Transacción de otro mes (no debe contar para marzo)
      createTransaction({
        ...baseTxParams,
        type: 'expense',
        amountCents: 5000,
        description: 'Febrero',
        occurredAt: '2026-02-28',
      }),
    ];

    const balance = calculateMonthlyBalance(transactions, {
      yearMonth: '2026-03',
      currency: 'EUR',
    });

    expect(balance).toEqual({
      yearMonth: '2026-03',
      currency: 'EUR',
      totalIncomeCents: 300000,
      totalExpenseCents: 100075, // 85050 + 15025
      netBalanceCents: 199925, // 300000 - 100075
      transactionCount: 3,
      incomeCount: 1,
      expenseCount: 2,
    });
  });

  it('debe retornar ceros y contadores vacíos para un mes sin movimientos', () => {
    const transactions = [
      createTransaction({
        ...baseTxParams,
        type: 'income',
        amountCents: 1000,
        description: 'Otro mes',
        occurredAt: '2026-01-15',
      }),
    ];

    const balance = calculateMonthlyBalance(transactions, {
      yearMonth: '2026-03',
      currency: 'EUR',
    });

    expect(balance).toEqual({
      yearMonth: '2026-03',
      currency: 'EUR',
      totalIncomeCents: 0,
      totalExpenseCents: 0,
      netBalanceCents: 0,
      transactionCount: 0,
      incomeCount: 0,
      expenseCount: 0,
    });
  });

  it('debe calcular correctamente un balance neto negativo (gastos mayores que ingresos)', () => {
    const transactions = [
      createTransaction({
        ...baseTxParams,
        type: 'income',
        amountCents: 50000,
        description: 'Venta menor',
        occurredAt: '2026-03-10',
      }),
      createTransaction({
        ...baseTxParams,
        type: 'expense',
        amountCents: 120000,
        description: 'Reparación coche',
        occurredAt: '2026-03-15',
      }),
    ];

    const balance = calculateMonthlyBalance(transactions, {
      yearMonth: '2026-03',
      currency: 'EUR',
    });

    expect(balance.totalIncomeCents).toBe(50000);
    expect(balance.totalExpenseCents).toBe(120000);
    expect(balance.netBalanceCents).toBe(-70000);
  });

  it('debe respetar los bordes exactos de mes (primer y último día, incluyendo años bisiestos)', () => {
    const transactions = [
      createTransaction({
        ...baseTxParams,
        type: 'income',
        amountCents: 1000,
        description: 'Bisiesto fin',
        occurredAt: '2024-02-29',
      }),
      createTransaction({
        ...baseTxParams,
        type: 'expense',
        amountCents: 500,
        description: 'Marzo inicio',
        occurredAt: '2024-03-01',
      }),
    ];

    const febBalance = calculateMonthlyBalance(transactions, {
      yearMonth: '2024-02',
      currency: 'EUR',
    });

    expect(febBalance.transactionCount).toBe(1);
    expect(febBalance.totalIncomeCents).toBe(1000);

    const marBalance = calculateMonthlyBalance(transactions, {
      yearMonth: '2024-03',
      currency: 'EUR',
    });

    expect(marBalance.transactionCount).toBe(1);
    expect(marBalance.totalExpenseCents).toBe(500);
  });

  it('debe lanzar un error estricto si hay transacciones con una moneda distinta a la solicitada', () => {
    const transactions = [
      createTransaction({
        ...baseTxParams,
        currency: 'USD',
        type: 'income',
        amountCents: 1000,
        description: 'USD tx',
        occurredAt: '2026-03-10',
      }),
    ];

    expect(() =>
      calculateMonthlyBalance(transactions, {
        yearMonth: '2026-03',
        currency: 'EUR',
      })
    ).toThrow(/divisa/i);
  });

  it('debe rechazar un año-mes con formato inválido o fuera de rango', () => {
    expect(() =>
      calculateMonthlyBalance([], {
        yearMonth: '2026-13',
        currency: 'EUR',
      })
    ).toThrow();
  });
});
