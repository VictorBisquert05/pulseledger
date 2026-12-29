import { Budget, UpdateBudgetInput } from '../../domain/budget.js';


export interface BudgetFilters {
  categoryId?: string;
  yearMonth?: string;
  currency?: string;
}

export interface BudgetRepository {
  create(budget: Budget): Promise<Budget>;
  findById(id: string): Promise<Budget | null>;
  findByCategoryMonthCurrency(
    categoryId: string,
    yearMonth: string,
    currency: string
  ): Promise<Budget | null>;
  findAll(filters?: BudgetFilters): Promise<Budget[]>;
  update(id: string, input: UpdateBudgetInput): Promise<Budget | null>;
  delete(id: string): Promise<boolean>;
  existsByCategoryId(categoryId: string): Promise<boolean>;
}
