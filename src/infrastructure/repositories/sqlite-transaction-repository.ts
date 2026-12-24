import {
  TransactionRepository,
  TransactionFilters,
} from '../../application/ports/transaction-repository.js';
import {
  Transaction,
  TransactionSchema,
  createTransaction,
  CreateTransactionInput,
} from '../../domain/transaction.js';
import { AppDatabase, getDb } from '../db/client.js';
import { transactions, SqliteTransactionSelect } from '../db/schema.js';
import { eq, and, gte, lte, desc } from 'drizzle-orm';

function toDomain(row: SqliteTransactionSelect): Transaction {
  return TransactionSchema.parse({
    id: row.id,
    type: row.type,
    amountCents: row.amountCents,
    currency: row.currency,
    description: row.description,
    category: row.category,
    occurredAt: row.occurredAt,
    subscriptionId: row.subscriptionId,
    createdAt: row.createdAt,
  });
}

export class SqliteTransactionRepository implements TransactionRepository {
  private readonly dbInstance: AppDatabase;

  constructor(dbInstance: AppDatabase = getDb()) {
    this.dbInstance = dbInstance;
  }

  async create(transaction: Transaction): Promise<Transaction> {
    const validated = TransactionSchema.parse(transaction);

    await this.dbInstance.insert(transactions).values({
      id: validated.id,
      type: validated.type,
      amountCents: validated.amountCents,
      currency: validated.currency,
      description: validated.description,
      category: validated.category,
      occurredAt: validated.occurredAt,
      subscriptionId: validated.subscriptionId,
      createdAt: validated.createdAt,
    });

    return validated;
  }

  async findById(id: string): Promise<Transaction | null> {
    const rows = await this.dbInstance
      .select()
      .from(transactions)
      .where(eq(transactions.id, id))
      .limit(1);

    if (rows.length === 0) {
      return null;
    }

    return toDomain(rows[0]);
  }

  async findAll(filters?: TransactionFilters): Promise<Transaction[]> {
    const conditions = [];

    if (filters?.type) {
      conditions.push(eq(transactions.type, filters.type));
    }
    if (filters?.category) {
      conditions.push(eq(transactions.category, filters.category));
    }
    if (filters?.currency) {
      conditions.push(eq(transactions.currency, filters.currency));
    }
    if (filters?.fromDate) {
      conditions.push(gte(transactions.occurredAt, filters.fromDate));
    }
    if (filters?.toDate) {
      conditions.push(lte(transactions.occurredAt, filters.toDate));
    }
    if (filters?.subscriptionId) {
      conditions.push(eq(transactions.subscriptionId, filters.subscriptionId));
    }

    const baseQuery = this.dbInstance.select().from(transactions);
    const filteredQuery = conditions.length > 0 ? baseQuery.where(and(...conditions)) : baseQuery;

    const rows = await filteredQuery.orderBy(
      desc(transactions.occurredAt),
      desc(transactions.createdAt)
    );

    return rows.map(toDomain);
  }

  async update(id: string, input: Partial<CreateTransactionInput>): Promise<Transaction | null> {
    const existing = await this.findById(id);
    if (!existing) {
      return null;
    }

    const updatedInput: CreateTransactionInput = {
      id: existing.id,
      type: input.type ?? existing.type,
      amountCents: input.amountCents ?? existing.amountCents,
      currency: input.currency ?? existing.currency,
      description: input.description ?? existing.description,
      category: input.category ?? existing.category,
      occurredAt: input.occurredAt ?? existing.occurredAt,
      subscriptionId:
        input.subscriptionId !== undefined ? input.subscriptionId : existing.subscriptionId,
      createdAt: existing.createdAt,
    };

    const validated = createTransaction(updatedInput);

    await this.dbInstance
      .update(transactions)
      .set({
        type: validated.type,
        amountCents: validated.amountCents,
        currency: validated.currency,
        description: validated.description,
        category: validated.category,
        occurredAt: validated.occurredAt,
        subscriptionId: validated.subscriptionId,
      })
      .where(eq(transactions.id, id));

    return validated;
  }

  async delete(id: string): Promise<boolean> {
    const existing = await this.findById(id);
    if (!existing) {
      return false;
    }

    await this.dbInstance.delete(transactions).where(eq(transactions.id, id));
    return true;
  }
}
