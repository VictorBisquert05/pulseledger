import {
  SubscriptionRepository,
  SubscriptionFilters,
} from '../../application/ports/subscription-repository.js';
import {
  Subscription,
  SubscriptionSchema,
  createSubscription,
  CreateSubscriptionInput,
} from '../../domain/subscription.js';
import { AppDatabase, getDb } from '../db/client.js';
import { subscriptions, SqliteSubscriptionSelect } from '../db/schema.js';
import { eq, and } from 'drizzle-orm';

function toDomain(row: SqliteSubscriptionSelect): Subscription {
  return SubscriptionSchema.parse({
    id: row.id,
    name: row.name,
    amountCents: row.amountCents,
    currency: row.currency,
    category: row.category,
    billingCycle: row.billingCycle,
    billingDay: row.billingDay,
    startDate: row.startDate,
    endDate: row.endDate,
    status: row.status,
    createdAt: row.createdAt,
  });
}

export class SqliteSubscriptionRepository implements SubscriptionRepository {
  private readonly dbInstance: AppDatabase;

  constructor(dbInstance: AppDatabase = getDb()) {
    this.dbInstance = dbInstance;
  }

  async create(subscription: Subscription): Promise<Subscription> {
    const validated = SubscriptionSchema.parse(subscription);

    await this.dbInstance.insert(subscriptions).values({
      id: validated.id,
      name: validated.name,
      amountCents: validated.amountCents,
      currency: validated.currency,
      category: validated.category,
      billingCycle: validated.billingCycle,
      billingDay: validated.billingDay,
      startDate: validated.startDate,
      endDate: validated.endDate,
      status: validated.status,
      createdAt: validated.createdAt,
    });

    return validated;
  }

  async findById(id: string): Promise<Subscription | null> {
    const rows = await this.dbInstance.select().from(subscriptions).where(eq(subscriptions.id, id)).limit(1);

    if (rows.length === 0) {
      return null;
    }

    return toDomain(rows[0]);
  }

  async findAll(filters?: SubscriptionFilters): Promise<Subscription[]> {
    const conditions = [];

    if (filters?.status) {
      conditions.push(eq(subscriptions.status, filters.status));
    }
    if (filters?.billingCycle) {
      conditions.push(eq(subscriptions.billingCycle, filters.billingCycle));
    }
    if (filters?.category) {
      conditions.push(eq(subscriptions.category, filters.category));
    }

    const query = conditions.length > 0 ? this.dbInstance.select().from(subscriptions).where(and(...conditions)) : this.dbInstance.select().from(subscriptions);

    const rows = await query;
    return rows.map(toDomain);
  }

  async update(id: string, input: Partial<CreateSubscriptionInput>): Promise<Subscription | null> {
    const existing = await this.findById(id);
    if (!existing) {
      return null;
    }

    const updatedInput = {
      id: existing.id,
      name: input.name ?? existing.name,
      amountCents: input.amountCents ?? existing.amountCents,
      currency: input.currency ?? existing.currency,
      category: input.category ?? existing.category,
      billingCycle: input.billingCycle ?? existing.billingCycle,
      billingDay: input.billingDay ?? existing.billingDay,
      startDate: input.startDate ?? existing.startDate,
      endDate: input.endDate !== undefined ? input.endDate : existing.endDate,
      status: input.status ?? existing.status,
      createdAt: existing.createdAt,
    };

    const validated = createSubscription(updatedInput);

    await this.dbInstance
      .update(subscriptions)
      .set({
        name: validated.name,
        amountCents: validated.amountCents,
        currency: validated.currency,
        category: validated.category,
        billingCycle: validated.billingCycle,
        billingDay: validated.billingDay,
        startDate: validated.startDate,
        endDate: validated.endDate,
        status: validated.status,
      })
      .where(eq(subscriptions.id, id));

    return validated;
  }

  async delete(id: string): Promise<boolean> {
    const existing = await this.findById(id);
    if (!existing) {
      return false;
    }

    await this.dbInstance.delete(subscriptions).where(eq(subscriptions.id, id));
    return true;
  }
}



