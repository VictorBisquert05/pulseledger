import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createTestDatabase, TestDatabaseContext } from './db-helper.js';
import { SqliteSubscriptionRepository } from '../../src/infrastructure/repositories/sqlite-subscription-repository.js';
import { createSubscription } from '../../src/domain/subscription.js';

describe('SqliteSubscriptionRepository (Integration)', () => {
  let context: TestDatabaseContext;
  let repository: SqliteSubscriptionRepository;

  beforeEach(() => {
    context = createTestDatabase();
    repository = new SqliteSubscriptionRepository(context.db);
  });

  afterEach(() => {
    context.cleanup();
  });

  it('should create and find a subscription by id', async () => {
    const sub = createSubscription({
      name: 'Netflix',
      amountCents: 1500,
      currency: 'EUR',
      category: 'Entretenimiento',
      billingCycle: 'monthly',
      billingDay: 15,
      startDate: '2026-01-01',
    });

    const created = await repository.create(sub);
    expect(created).toEqual(sub);

    const found = await repository.findById(sub.id);
    expect(found).toEqual(sub);
  });

  it('should return null when subscription id is not found', async () => {
    const found = await repository.findById('00000000-0000-0000-0000-000000000000');
    expect(found).toBeNull();
  });

  it('should find all subscriptions with optional filters', async () => {
    const sub1 = createSubscription({
      name: 'Netflix',
      amountCents: 1500,
      currency: 'EUR',
      category: 'Entretenimiento',
      billingCycle: 'monthly',
      billingDay: 15,
      startDate: '2026-01-01',
      status: 'active',
    });

    const sub2 = createSubscription({
      name: 'Gym',
      amountCents: 4000,
      currency: 'EUR',
      category: 'Salud',
      billingCycle: 'monthly',
      billingDay: 1,
      startDate: '2026-01-01',
      status: 'paused',
    });

    const sub3 = createSubscription({
      name: 'Spotify',
      amountCents: 1000,
      currency: 'EUR',
      category: 'Entretenimiento',
      billingCycle: 'yearly',
      billingDay: 10,
      startDate: '2026-01-01',
      status: 'active',
    });

    await repository.create(sub1);
    await repository.create(sub2);
    await repository.create(sub3);

    const all = await repository.findAll();
    expect(all).toHaveLength(3);

    const activeOnly = await repository.findAll({ status: 'active' });
    expect(activeOnly).toHaveLength(2);
    expect(activeOnly.map((s) => s.name)).toEqual(expect.arrayContaining(['Netflix', 'Spotify']));

    const entertainmentOnly = await repository.findAll({ category: 'Entretenimiento' });
    expect(entertainmentOnly).toHaveLength(2);

    const yearlyOnly = await repository.findAll({ billingCycle: 'yearly' });
    expect(yearlyOnly).toHaveLength(1);
    expect(yearlyOnly[0].name).toBe('Spotify');
  });

  it('should update an existing subscription', async () => {
    const sub = createSubscription({
      name: 'Netflix',
      amountCents: 1500,
      currency: 'EUR',
      category: 'Entretenimiento',
      billingCycle: 'monthly',
      billingDay: 15,
      startDate: '2026-01-01',
    });

    await repository.create(sub);

    const updated = await repository.update(sub.id, {
      amountCents: 1800,
      status: 'paused',
    });

    expect(updated).not.toBeNull();
    expect(updated?.amountCents).toBe(1800);
    expect(updated?.status).toBe('paused');
    expect(updated?.name).toBe('Netflix');

    const found = await repository.findById(sub.id);
    expect(found?.amountCents).toBe(1800);
    expect(found?.status).toBe('paused');
  });

  it('should return null when updating non-existent subscription', async () => {
    const updated = await repository.update('00000000-0000-0000-0000-000000000000', {
      amountCents: 2000,
    });
    expect(updated).toBeNull();
  });

  it('should delete an existing subscription', async () => {
    const sub = createSubscription({
      name: 'Netflix',
      amountCents: 1500,
      currency: 'EUR',
      category: 'Entretenimiento',
      billingCycle: 'monthly',
      billingDay: 15,
      startDate: '2026-01-01',
    });

    await repository.create(sub);

    const deleted = await repository.delete(sub.id);
    expect(deleted).toBe(true);

    const found = await repository.findById(sub.id);
    expect(found).toBeNull();

    const deleteAgain = await repository.delete(sub.id);
    expect(deleteAgain).toBe(false);
  });
});

