import { Budget, BudgetAlertStatus, BudgetSchema } from './budget.js';
import { Category, CategorySchema, normalizeCategoryName } from './category.js';
import { Transaction, TransactionSchema } from './transaction.js';

export interface BudgetEvaluation {
  budget: Budget;
  category: Category;
  spentCents: number;
  remainingCents: number;
  overspentCents: number;
  usagePercent: number;
  alertStatus: BudgetAlertStatus;
  isThresholdReached: boolean;
  isOverBudget: boolean;
}

export interface MonthlyBudgetReport {
  yearMonth: string;
  currency: string;
  totalBudgetedCents: number;
  totalSpentCents: number;
  totalRemainingCents: number;
  budgetsCount: number;
  warningCount: number;
  exceededCount: number;
  items: BudgetEvaluation[];
  alerts: BudgetEvaluation[];
}

/**
 * Evalúa de forma pura el consumo y estado de alerta de un presupuesto dado frente
 * a un listado de transacciones y su categoría asociada.
 * 
 * Lanza un error si hay transacciones con una moneda distinta a la del presupuesto.
 */
export function evaluateBudget(
  budget: Budget,
  category: Category,
  transactions: readonly Transaction[]
): BudgetEvaluation {
  const validatedBudget = BudgetSchema.parse(budget);
  const validatedCategory = CategorySchema.parse(category);
  const validatedTransactions = transactions.map((tx) => TransactionSchema.parse(tx));

  let spentCents = 0;

  for (const tx of validatedTransactions) {
    if (tx.currency !== validatedBudget.currency) {
      throw new Error(
        `Conflicto de divisa: la transacción ${tx.id} tiene moneda '${tx.currency}', pero el presupuesto tiene '${validatedBudget.currency}'.`
      );
    }

    // Solo se computan gastos del mes del presupuesto y de la categoría normalizada
    if (
      tx.type === 'expense' &&
      tx.occurredAt.startsWith(validatedBudget.yearMonth) &&
      normalizeCategoryName(tx.category) === validatedCategory.normalizedName
    ) {
      spentCents += tx.amountCents;
    }
  }

  const remainingCents = validatedBudget.amountCents - spentCents;
  const overspentCents = Math.max(0, spentCents - validatedBudget.amountCents);
  
  // Porcentaje con 2 decimales para representación (ej. 85.45)
  const usagePercent = Math.round((spentCents * 10000) / validatedBudget.amountCents) / 100;

  const isOverBudget = spentCents > validatedBudget.amountCents;
  const isThresholdReached =
    spentCents >= validatedBudget.amountCents ||
    spentCents * 100 >= validatedBudget.amountCents * validatedBudget.warningThresholdPercent;

  let alertStatus: BudgetAlertStatus = 'ok';
  if (spentCents >= validatedBudget.amountCents) {
    alertStatus = 'exceeded';
  } else if (isThresholdReached) {
    alertStatus = 'warning';
  }

  return {
    budget: validatedBudget,
    category: validatedCategory,
    spentCents,
    remainingCents,
    overspentCents,
    usagePercent,
    alertStatus,
    isThresholdReached,
    isOverBudget,
  };
}

/**
 * Evalúa un conjunto de presupuestos para un mes y moneda dados, generando un reporte
 * consolidado con totales, contadores de alerta y listado ordenado de alertas.
 */
export function evaluateMonthlyBudgets(
  budgets: readonly Budget[],
  categories: readonly Category[],
  transactions: readonly Transaction[],
  yearMonth: string,
  currency: string
): MonthlyBudgetReport {
  const categoryMap = new Map<string, Category>();
  for (const cat of categories) {
    const validated = CategorySchema.parse(cat);
    categoryMap.set(validated.id, validated);
  }

  const filteredBudgets = budgets.filter(
    (b) => b.yearMonth === yearMonth && b.currency === currency
  );

  let totalBudgetedCents = 0;
  let totalSpentCents = 0;
  let warningCount = 0;
  let exceededCount = 0;

  const items: BudgetEvaluation[] = [];

  for (const budget of filteredBudgets) {
    const category = categoryMap.get(budget.categoryId);
    if (!category) {
      throw new Error(`Categoría con ID '${budget.categoryId}' no encontrada para evaluar el presupuesto.`);
    }

    // Filtrar previamente las transacciones que coinciden con la moneda del presupuesto para evitar falsos conflictos
    const budgetTransactions = transactions.filter((tx) => tx.currency === budget.currency);

    const evaluation = evaluateBudget(budget, category, budgetTransactions);
    items.push(evaluation);

    totalBudgetedCents += budget.amountCents;
    totalSpentCents += evaluation.spentCents;

    if (evaluation.alertStatus === 'warning') {
      warningCount += 1;
    } else if (evaluation.alertStatus === 'exceeded') {
      exceededCount += 1;
    }
  }

  const totalRemainingCents = totalBudgetedCents - totalSpentCents;

  // Filtrar alertas (alertStatus !== 'ok') y ordenar por criticidad (exceeded primero) y porcentaje descendente
  const alerts = items
    .filter((item) => item.alertStatus !== 'ok')
    .sort((a, b) => {
      const priorityA = a.alertStatus === 'exceeded' ? 2 : 1;
      const priorityB = b.alertStatus === 'exceeded' ? 2 : 1;
      if (priorityA !== priorityB) {
        return priorityB - priorityA; // exceeded (2) antes que warning (1)
      }
      return b.usagePercent - a.usagePercent; // mayor porcentaje primero
    });

  return {
    yearMonth,
    currency,
    totalBudgetedCents,
    totalSpentCents,
    totalRemainingCents,
    budgetsCount: filteredBudgets.length,
    warningCount,
    exceededCount,
    items,
    alerts,
  };
}
