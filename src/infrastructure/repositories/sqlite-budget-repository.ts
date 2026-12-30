import {
  BudgetRepository,
  BudgetFilters,
} from '../../application/ports/budget-repository.js';
import {
  Budget,
  BudgetSchema,
  createBudget,
  UpdateBudgetInput,
} from '../../domain/budget.js';
import { AppDatabase, getDb } from '../db/client.js';
import { budgets, SqliteBudgetSelect } from '../db/schema.js';
import { eq, and } from 'drizzle-orm';

function toDomain(row: SqliteBudgetSelect): Budget {
  return BudgetSchema.parse({
    id: row.id,
    categoryId: row.categoryId,
    yearMonth: row.yearMonth,
    amountCents: row.amountCents,
    currency: row.currency,
    warningThresholdPercent: row.warningThresholdPercent,
    createdAt: row.createdAt,
  });
}

export class SqliteBudgetRepository implements BudgetRepository {
  private readonly dbInstance: AppDatabase;

  constructor(dbInstance: AppDatabase = getDb()) {
    this.dbInstance = dbInstance;
  }

  async create(budget: Budget): Promise<Budget> {
    const validated = BudgetSchema.parse(budget);

    await this.dbInstance.insert(budgets).values({
      id: validated.id,
      categoryId: validated.categoryId,
      yearMonth: validated.yearMonth,
      amountCents: validated.amountCents,
      currency: validated.currency,
      warningThresholdPercent: validated.warningThresholdPercent,
      createdAt: validated.createdAt,
    });

    return validated;
  }

  async findById(id: string): Promise<Budget | null> {
    const rows = await this.dbInstance
      .select()
      .from(budgets)
      .where(eq(budgets.id, id))
      .limit(1);

    if (rows.length === 0) {
      return null;
    }

    return toDomain(rows[0]);
  }

  async findByCategoryMonthCurrency(
    categoryId: string,
    yearMonth: string,
    currency: string
  ): Promise<Budget | null> {
    const rows = await this.dbInstance
      .select()
      .from(budgets)
      .where(
        and(
          eq(budgets.categoryId, categoryId),
          eq(budgets.yearMonth, yearMonth),
          eq(budgets.currency, currency.trim().toUpperCase()),
        ),
      )
      .limit(1);

    if (rows.length === 0) {
      return null;
    }

    return toDomain(rows[0]);
  }

  async findAll(filters?: BudgetFilters): Promise<Budget[]> {
    const conditions = [];

    if (filters?.categoryId) {
      conditions.push(eq(budgets.categoryId, filters.categoryId));
    }

    if (filters?.yearMonth) {
      conditions.push(eq(budgets.yearMonth, filters.yearMonth));
    }

    const currency = filters?.currency?.trim().toUpperCase();
    if (currency) {
      conditions.push(eq(budgets.currency, currency));
    }

    const query =
      conditions.length > 0
        ? this.dbInstance.select().from(budgets).where(and(...conditions))
        : this.dbInstance.select().from(budgets);

    const rows = await query;
    return rows.map(toDomain);
  }

  async update(id: string, input: UpdateBudgetInput): Promise<Budget | null> {
    const existing = await this.findById(id);
    if (!existing) {
      return null;
    }

    const updatedInput = {
      id: existing.id,
      categoryId: input.categoryId ?? existing.categoryId,
      yearMonth: input.yearMonth ?? existing.yearMonth,
      amountCents: input.amountCents ?? existing.amountCents,
      currency: input.currency ?? existing.currency,
      warningThresholdPercent:
        input.warningThresholdPercent !== undefined
          ? input.warningThresholdPercent
          : existing.warningThresholdPercent,
      createdAt: existing.createdAt,
    };

    const validated = createBudget(updatedInput);

    await this.dbInstance
      .update(budgets)
      .set({
        categoryId: validated.categoryId,
        yearMonth: validated.yearMonth,
        amountCents: validated.amountCents,
        currency: validated.currency,
        warningThresholdPercent: validated.warningThresholdPercent,
      })
      .where(eq(budgets.id, id));

    return validated;
  }

  async delete(id: string): Promise<boolean> {
    const existing = await this.findById(id);
    if (!existing) {
      return false;
    }

    await this.dbInstance.delete(budgets).where(eq(budgets.id, id));
    return true;
  }

  async existsByCategoryId(categoryId: string): Promise<boolean> {
    const rows = await this.dbInstance
      .select({ id: budgets.id })
      .from(budgets)
      .where(eq(budgets.categoryId, categoryId))
      .limit(1);

    return rows.length > 0;
  }
}
