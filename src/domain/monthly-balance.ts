import { z } from 'zod';
import { CurrencySchema, YearMonthSchema } from './money.js';
import { Transaction, TransactionSchema } from './transaction.js';

export const MonthlyBalanceInputSchema = z.object({
  yearMonth: YearMonthSchema,
  currency: CurrencySchema,
});

export type MonthlyBalanceInput = z.infer<typeof MonthlyBalanceInputSchema>;

export interface MonthlyBalance {
  yearMonth: string;
  currency: string;
  totalIncomeCents: number;
  totalExpenseCents: number;
  netBalanceCents: number; // totalIncomeCents - totalExpenseCents (puede ser negativo)
  transactionCount: number;
  incomeCount: number;
  expenseCount: number;
}

/**
 * Calcula de forma pura el balance mensual a partir de un listado de transacciones,
 * filtrando por el mes contable (YYYY-MM basado en el prefijo de occurredAt) y la moneda.
 * 
 * Lanza un error si hay transacciones con una moneda distinta a la solicitada.
 */
export function calculateMonthlyBalance(
  transactions: readonly Transaction[],
  input: MonthlyBalanceInput
): MonthlyBalance {
  const { yearMonth, currency } = MonthlyBalanceInputSchema.parse(input);

  const validatedTransactions = transactions.map((tx) => TransactionSchema.parse(tx));

  let totalIncomeCents = 0;
  let totalExpenseCents = 0;
  let incomeCount = 0;
  let expenseCount = 0;

  for (const tx of validatedTransactions) {
    // Validar moneda estricta para evitar mezclar divisas en un mismo cálculo de balance
    if (tx.currency !== currency) {
      throw new Error(
        `Conflicto de divisa: la transacción ${tx.id} tiene moneda '${tx.currency}', pero se esperaba '${currency}'.`
      );
    }

    // Filtrar por mes contable (occurredAt comienza con YYYY-MM)
    if (tx.occurredAt.startsWith(yearMonth)) {
      if (tx.type === 'income') {
        totalIncomeCents += tx.amountCents;
        incomeCount += 1;
      } else if (tx.type === 'expense') {
        totalExpenseCents += tx.amountCents;
        expenseCount += 1;
      }
    }
  }

  const netBalanceCents = totalIncomeCents - totalExpenseCents;
  const transactionCount = incomeCount + expenseCount;

  return {
    yearMonth,
    currency,
    totalIncomeCents,
    totalExpenseCents,
    netBalanceCents,
    transactionCount,
    incomeCount,
    expenseCount,
  };
}
