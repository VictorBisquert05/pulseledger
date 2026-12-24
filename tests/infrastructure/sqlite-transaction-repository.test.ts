import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createTestDatabase, TestDatabaseContext } from './db-helper.js';
import { SqliteTransactionRepository } from '../../src/infrastructure/repositories/sqlite-transaction-repository.js';
import { SqliteSubscriptionRepository } from '../../src/infrastructure/repositories/sqlite-subscription-repository.js';
import { createTransaction } from '../../src/domain/transaction.js';
import { createSubscription } from '../../src/domain/subscription.js';

describe('SqliteTransactionRepository (Integration)', () => {
  let context: TestDatabaseContext;
  let transactionRepo: SqliteTransactionRepository;
  let subscriptionRepo: SqliteSubscriptionRepository;

  beforeEach(() => {
    context = createTestDatabase();
    transactionRepo = new SqliteTransactionRepository(context.db);
    subscriptionRepo = new SqliteSubscriptionRepository(context.db);
  });

  afterEach(() => {
    context.cleanup();
  });

  it('should create and find a transaction by id', async () => {
    const tx = createTransaction({
      type: 'expense',
      amountCents: 2450,
      currency: 'EUR',
      description: 'Compra supermercado',
      category: 'Alimentación',
      occurredAt: '2026-03-10',
    });

    const created = await transactionRepo.create(tx);
    expect(created).toEqual(tx);

    const found = await transactionRepo.findById(tx.id);
    expect(found).toEqual(tx);
  });

  it('should return null when transaction id is not found', async () => {
    const found = await transactionRepo.findById('00000000-0000-0000-0000-000000000000');
    expect(found).toBeNull();
  });

  it('should return transactions ordered by occurredAt descending and createdAt descending', async () => {
    const txOld = createTransaction({
      type: 'expense',
      amountCents: 1000,
      currency: 'EUR',
      description: 'Café antiguo',
      category: 'Ocio',
      occurredAt: '2026-01-05',
      createdAt: '2026-01-05T10:00:00.000Z',
    });

    const txSameDayEarlier = createTransaction({
      type: 'income',
      amountCents: 200000,
      currency: 'EUR',
      description: 'Nómina',
      category: 'Salario',
      occurredAt: '2026-02-01',
      createdAt: '2026-02-01T08:00:00.000Z',
    });

    const txSameDayLater = createTransaction({
      type: 'expense',
      amountCents: 5000,
      currency: 'EUR',
      description: 'Cena',
      category: 'Ocio',
      occurredAt: '2026-02-01',
      createdAt: '2026-02-01T21:00:00.000Z',
    });

    await transactionRepo.create(txOld);
    await transactionRepo.create(txSameDayEarlier);
    await transactionRepo.create(txSameDayLater);

    const all = await transactionRepo.findAll();
    expect(all.map((t) => t.id)).toEqual([
      txSameDayLater.id,
      txSameDayEarlier.id,
      txOld.id,
    ]);
  });

  it('should filter transactions by type, category, currency, date range and subscriptionId', async () => {
    const sub = createSubscription({
      name: 'GitHub Copilot',
      amountCents: 1000,
      currency: 'USD',
      category: 'Software',
      billingCycle: 'monthly',
      billingDay: 10,
      startDate: '2026-01-01',
    });
    await subscriptionRepo.create(sub);

    const tx1 = createTransaction({
      type: 'expense',
      amountCents: 1000,
      currency: 'USD',
      description: 'Copilot Febrero',
      category: 'Software',
      occurredAt: '2026-02-10',
      subscriptionId: sub.id,
    });

    const tx2 = createTransaction({
      type: 'expense',
      amountCents: 4500,
      currency: 'EUR',
      description: 'Libro técnico',
      category: 'Educación',
      occurredAt: '2026-02-15',
    });

    const tx3 = createTransaction({
      type: 'income',
      amountCents: 150000,
      currency: 'EUR',
      description: 'Freelance',
      category: 'Ingresos',
      occurredAt: '2026-03-01',
    });

    const tx4 = createTransaction({
      type: 'expense',
      amountCents: 1000,
      currency: 'USD',
      description: 'Copilot Marzo',
      category: 'Software',
      occurredAt: '2026-03-10',
      subscriptionId: sub.id,
    });

    await transactionRepo.create(tx1);
    await transactionRepo.create(tx2);
    await transactionRepo.create(tx3);
    await transactionRepo.create(tx4);

    expect(await transactionRepo.findAll({ type: 'income' })).toHaveLength(1);
    expect(await transactionRepo.findAll({ category: 'Software' })).toHaveLength(2);
    expect(await transactionRepo.findAll({ currency: 'EUR' })).toHaveLength(2);
    expect(await transactionRepo.findAll({ subscriptionId: sub.id })).toHaveLength(2);

    const combined = await transactionRepo.findAll({
      type: 'expense',
      currency: 'USD',
      category: 'Software',
      fromDate: '2026-02-01',
      toDate: '2026-02-28',
      subscriptionId: sub.id,
    });
    expect(combined).toHaveLength(1);
    expect(combined[0].id).toBe(tx1.id);
  });

  it('should update an existing transaction and return null for non-existent id', async () => {
    const tx = createTransaction({
      type: 'expense',
      amountCents: 1200,
      currency: 'EUR',
      description: 'Desayuno',
      category: 'Alimentación',
      occurredAt: '2026-02-20',
    });
    await transactionRepo.create(tx);

    const updated = await transactionRepo.update(tx.id, {
      amountCents: 1550,
      description: 'Desayuno especial',
      category: 'Ocio',
    });

    expect(updated).not.toBeNull();
    expect(updated?.amountCents).toBe(1550);
    expect(updated?.description).toBe('Desayuno especial');
    expect(updated?.category).toBe('Ocio');

    const persisted = await transactionRepo.findById(tx.id);
    expect(persisted).toEqual(updated);

    const missing = await transactionRepo.update('00000000-0000-0000-0000-000000000000', {
      amountCents: 999,
    });
    expect(missing).toBeNull();
  });

  it('should delete an existing transaction', async () => {
    const tx = createTransaction({
      type: 'income',
      amountCents: 5000,
      currency: 'EUR',
      description: 'Reembolso',
      category: 'Varios',
      occurredAt: '2026-02-22',
    });
    await transactionRepo.create(tx);

    expect(await transactionRepo.delete(tx.id)).toBe(true);
    expect(await transactionRepo.findById(tx.id)).toBeNull();
    expect(await transactionRepo.delete(tx.id)).toBe(false);
  });

  it('should set subscriptionId to null (ON DELETE SET NULL) when linked subscription is deleted', async () => {
    const sub = createSubscription({
      name: 'Netflix',
      amountCents: 1599,
      currency: 'EUR',
      category: 'Entretenimiento',
      billingCycle: 'monthly',
      billingDay: 5,
      startDate: '2026-01-01',
    });
    await subscriptionRepo.create(sub);

    const tx = createTransaction({
      type: 'expense',
      amountCents: 1599,
      currency: 'EUR',
      description: 'Cobro Netflix',
      category: 'Entretenimiento',
      occurredAt: '2026-02-05',
      subscriptionId: sub.id,
    });
    await transactionRepo.create(tx);

    const deletedSub = await subscriptionRepo.delete(sub.id);
    expect(deletedSub).toBe(true);

    const preservedTx = await transactionRepo.findById(tx.id);
    expect(preservedTx).not.toBeNull();
    expect(preservedTx?.subscriptionId).toBeNull();
    expect(preservedTx?.amountCents).toBe(1599);
  });
});
