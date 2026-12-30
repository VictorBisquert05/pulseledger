import { z } from 'zod';
import { MonthlyBudgetReport, evaluateMonthlyBudgets } from '../../domain/budget-evaluation.js';
import { YearMonthSchema, CurrencySchema } from '../../domain/money.js';
import { BudgetRepository } from '../ports/budget-repository.js';
import { CategoryRepository } from '../ports/category-repository.js';
import { TransactionRepository } from '../ports/transaction-repository.js';

export const EvaluateMonthlyBudgetsQuerySchema = z.object({
  yearMonth: YearMonthSchema,
  currency: CurrencySchema.transform((val) => val.trim().toUpperCase()),
});

function getMonthDateRange(yearMonth: string): { fromDate: string; toDate: string } {
  const [yearStr, monthStr] = yearMonth.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);

  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const paddedMonth = String(month).padStart(2, '0');
  const paddedLastDay = String(lastDay).padStart(2, '0');

  return {
    fromDate: `${yearStr}-${paddedMonth}-01`,
    toDate: `${yearStr}-${paddedMonth}-${paddedLastDay}`,
  };
}

export async function evaluateMonthlyBudgetsUseCase(
  query: unknown,
  budgetRepo: BudgetRepository,
  categoryRepo: CategoryRepository,
  transactionRepo: TransactionRepository,
): Promise<MonthlyBudgetReport> {
  const parsedQuery = EvaluateMonthlyBudgetsQuerySchema.parse(query);
  const { fromDate, toDate } = getMonthDateRange(parsedQuery.yearMonth);

  const budgets = await budgetRepo.findAll({
    yearMonth: parsedQuery.yearMonth,
    currency: parsedQuery.currency,
  });

  const categories = await categoryRepo.findAll();
  const transactions = await transactionRepo.findAll({
    type: 'expense',
    currency: parsedQuery.currency,
    fromDate,
    toDate,
  });

  return evaluateMonthlyBudgets(
    budgets,
    categories,
    transactions,
    parsedQuery.yearMonth,
    parsedQuery.currency,
  );
}
