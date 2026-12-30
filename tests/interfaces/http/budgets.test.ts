import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestApp, TestAppEnvironment } from './test-app-helper.js';
import { createTransaction } from '../../../src/domain/transaction.js';

describe('Budgets API Integration', () => {
  let env: TestAppEnvironment;

  beforeAll(async () => {
    env = await createTestApp();
  });

  afterAll(async () => {
    await env.cleanup();
  });

  it('creates 201 and retrieves a budget successfully (POST & GET /budgets/:id)', async () => {
    const catRes = await fetch(`${env.baseUrl}/categories`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Comida', kind: 'expense', color: '#123456' }),
    });
    const category = (await catRes.json()) as { id: string };

    const budgetPayload = {
      categoryId: category.id,
      amountCents: 45000,
      yearMonth: '2026-05',
      currency: 'EUR',
    };

    const createRes = await fetch(`${env.baseUrl}/budgets`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(budgetPayload),
    });

    expect(createRes.status).toBe(201);
    const created = (await createRes.json()) as {
      id: string;
      categoryId: string;
      amountCents: number;
      yearMonth: string;
      currency: string;
    };
    expect(created.id).toBeDefined();
    expect(created.categoryId).toBe(category.id);
    expect(created.amountCents).toBe(45000);
    expect(created.yearMonth).toBe('2026-05');
    expect(created.currency).toBe('EUR');

    const getRes = await fetch(`${env.baseUrl}/budgets/${created.id}`);
    expect(getRes.status).toBe(200);
    const fetched = (await getRes.json()) as { id: string; amountCents: number };
    expect(fetched.id).toBe(created.id);
    expect(fetched.amountCents).toBe(45000);
  });

  it('lists budgets with filters (categoryId, yearMonth, currency) (GET /budgets)', async () => {
    const catRes = await fetch(`${env.baseUrl}/categories`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Entretenimiento', kind: 'expense' }),
    });
    const category = (await catRes.json()) as { id: string };

    await fetch(`${env.baseUrl}/budgets`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        categoryId: category.id,
        amountCents: 20000,
        yearMonth: '2026-06',
        currency: 'USD',
      }),
    });

    const listRes = await fetch(`${env.baseUrl}/budgets?currency=USD&yearMonth=2026-06`);
    expect(listRes.status).toBe(200);
    const list = (await listRes.json()) as Array<{ currency: string; yearMonth: string }>;
    expect(list.length).toBeGreaterThanOrEqual(1);
    expect(list.every((b) => b.currency === 'USD' && b.yearMonth === '2026-06')).toBe(true);
  });

  it('updates budget successfully (PATCH /budgets/:id)', async () => {
    const catRes = await fetch(`${env.baseUrl}/categories`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Servicios', kind: 'expense' }),
    });
    const category = (await catRes.json()) as { id: string };

    const createRes = await fetch(`${env.baseUrl}/budgets`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        categoryId: category.id,
        amountCents: 10000,
        yearMonth: '2026-07',
        currency: 'EUR',
      }),
    });
    const created = (await createRes.json()) as { id: string };

    const patchRes = await fetch(`${env.baseUrl}/budgets/${created.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ amountCents: 15000 }),
    });
    expect(patchRes.status).toBe(200);
    const patched = (await patchRes.json()) as { amountCents: number };
    expect(patched.amountCents).toBe(15000);
  });

  it('deletes budget successfully (DELETE /budgets/:id -> 204)', async () => {
    const catRes = await fetch(`${env.baseUrl}/categories`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Temporal Presupuesto', kind: 'expense' }),
    });
    const category = (await catRes.json()) as { id: string };

    const createRes = await fetch(`${env.baseUrl}/budgets`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        categoryId: category.id,
        amountCents: 5000,
        yearMonth: '2026-08',
        currency: 'EUR',
      }),
    });
    const created = (await createRes.json()) as { id: string };

    const deleteRes = await fetch(`${env.baseUrl}/budgets/${created.id}`, {
      method: 'DELETE',
    });
    expect(deleteRes.status).toBe(204);

    const getRes = await fetch(`${env.baseUrl}/budgets/${created.id}`);
    expect(getRes.status).toBe(404);
  });

  it('returns 400 when payload is invalid or fields are missing', async () => {
    const invalidRes = await fetch(`${env.baseUrl}/budgets`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        categoryId: 'not-a-uuid',
        amountCents: -10,
        yearMonth: 'invalid-month',
        currency: 'INVALID',
      }),
    });
    expect(invalidRes.status).toBe(400);
    const body = (await invalidRes.json()) as { error: { code: string } };
    expect(body.error.code).toBe('VALIDATION_ERROR');
  });

  it('returns 404 when category does not exist during budget creation', async () => {
    const nonExistentCategoryId = '123e4567-e89b-12d3-a456-426614174000';
    const res = await fetch(`${env.baseUrl}/budgets`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        categoryId: nonExistentCategoryId,
        amountCents: 10000,
        yearMonth: '2026-09',
        currency: 'EUR',
      }),
    });
    expect(res.status).toBe(404);
    const body = (await res.json()) as { error: { code: string } };
    expect(body.error.code).toBe('NOT_FOUND');
  });

  it('returns 409 Conflict when creating duplicate budget (categoryId, yearMonth, currency)', async () => {
    const catRes = await fetch(`${env.baseUrl}/categories`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Educación', kind: 'expense' }),
    });
    const category = (await catRes.json()) as { id: string };

    const payload = {
      categoryId: category.id,
      amountCents: 30000,
      yearMonth: '2026-10',
      currency: 'EUR',
    };

    const firstRes = await fetch(`${env.baseUrl}/budgets`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    expect(firstRes.status).toBe(201);

    const dupRes = await fetch(`${env.baseUrl}/budgets`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    expect(dupRes.status).toBe(409);
    const dupBody = (await dupRes.json()) as { error: { code: string } };
    expect(dupBody.error.code).toBe('CONFLICT');
  });

  it('evaluates monthly budgets with mixed currencies successfully (GET /budgets/evaluation)', async () => {
    const catRes = await fetch(`${env.baseUrl}/categories`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Supermercado', kind: 'expense' }),
    });
    const category = (await catRes.json()) as { id: string };

    // Create budget in EUR
    await fetch(`${env.baseUrl}/budgets`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        categoryId: category.id,
        amountCents: 50000,
        yearMonth: '2026-03',
        currency: 'EUR',
      }),
    });

    // Create expenses in EUR and USD
    await env.transactionRepository.create(
      createTransaction({
        date: '2026-03-10',
        amountCents: 20000,
        type: 'expense',
        currency: 'EUR',
        category: 'Supermercado',
        occurredAt: '2026-03-10',
        description: 'Compra EUR',
      })
    );
    await env.transactionRepository.create(
      createTransaction({
        date: '2026-03-12',
        amountCents: 90000,
        type: 'expense',
        currency: 'USD',
        category: 'Supermercado',
        occurredAt: '2026-03-12',
        description: 'Compra USD',
      })
    );

    // Evaluate EUR for 2026-03
    const evalRes = await fetch(`${env.baseUrl}/budgets/evaluation?yearMonth=2026-03&currency=EUR`);
    expect(evalRes.status).toBe(200);
    const report = (await evalRes.json()) as {
      yearMonth: string;
      currency: string;
      totalBudgetedCents: number;
      totalSpentCents: number;
      items: Array<{
        spentCents: number;
        budget: { amountCents: number };
        alertStatus: string;
      }>;
    };

    expect(report.yearMonth).toBe('2026-03');
    expect(report.currency).toBe('EUR');
    expect(report.totalBudgetedCents).toBe(50000);
    // Only EUR transaction (20000) should be included, USD ignored
    expect(report.totalSpentCents).toBe(20000);
    expect(report.items.length).toBe(1);
    expect(report.items[0]!.spentCents).toBe(20000);
    expect(report.items[0]!.budget.amountCents).toBe(50000);
    expect(report.items[0]!.alertStatus).toBe('ok');
  });
});
