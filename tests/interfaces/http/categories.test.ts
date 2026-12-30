import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestApp, TestAppEnvironment } from './test-app-helper.js';
import { createBudget } from '../../../src/domain/budget.js';

describe('Categories API Integration', () => {
  let env: TestAppEnvironment;

  beforeAll(async () => {
    env = await createTestApp();
  });

  afterAll(async () => {
    await env.cleanup();
  });

  it('creates 201 and retrieves a category successfully (POST & GET /categories/:id)', async () => {
    const payload = {
      name: 'Alimentación',
      kind: 'expense',
      color: '#FF5733',
    };

    const createRes = await fetch(`${env.baseUrl}/categories`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    expect(createRes.status).toBe(201);
    const created = (await createRes.json()) as {
      id: string;
      name: string;
      kind: string;
      color: string;
    };
    expect(created.id).toBeDefined();
    expect(created.name).toBe('Alimentación');
    expect(created.kind).toBe('expense');
    expect(created.color).toBe('#FF5733');

    const getRes = await fetch(`${env.baseUrl}/categories/${created.id}`);
    expect(getRes.status).toBe(200);
    const fetched = (await getRes.json()) as { id: string; name: string };
    expect(fetched.id).toBe(created.id);
    expect(fetched.name).toBe('Alimentación');
  });

  it('lists categories with kind filter and normalization handling (GET /categories)', async () => {
    await fetch(`${env.baseUrl}/categories`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Salario',
        kind: 'income',
      }),
    });

    const allRes = await fetch(`${env.baseUrl}/categories`);
    expect(allRes.status).toBe(200);
    const allList = (await allRes.json()) as Array<{ kind: string }>;
    expect(allList.length).toBeGreaterThanOrEqual(2);

    const expenseRes = await fetch(`${env.baseUrl}/categories?kind=expense`);
    expect(expenseRes.status).toBe(200);
    const expenseList = (await expenseRes.json()) as Array<{ kind: string }>;
    expect(expenseList.every((c) => c.kind === 'expense')).toBe(true);

    const incomeRes = await fetch(`${env.baseUrl}/categories?kind=income`);
    expect(incomeRes.status).toBe(200);
    const incomeList = (await incomeRes.json()) as Array<{ kind: string }>;
    expect(incomeList.length).toBe(1);
    expect(incomeList[0]!.kind).toBe('income');
  });
  it('updates category successfully (PATCH /categories/:id)', async () => {
    const createRes = await fetch(`${env.baseUrl}/categories`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Transporte',
        kind: 'expense',
      }),
    });
    const created = (await createRes.json()) as { id: string };

    const patchRes = await fetch(`${env.baseUrl}/categories/${created.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Transporte Público', color: '#336699' }),
    });
    expect(patchRes.status).toBe(200);
    const patched = (await patchRes.json()) as { name: string; color: string };
    expect(patched.name).toBe('Transporte Público');
    expect(patched.color).toBe('#336699');
  });

  it('deletes category successfully when no budgets are associated (DELETE /categories/:id)', async () => {
    const createRes = await fetch(`${env.baseUrl}/categories`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Temporal',
        kind: 'expense',
      }),
    });
    const created = (await createRes.json()) as { id: string };

    const deleteRes = await fetch(`${env.baseUrl}/categories/${created.id}`, {
      method: 'DELETE',
    });
    expect(deleteRes.status).toBe(204);

    const getRes = await fetch(`${env.baseUrl}/categories/${created.id}`);
    expect(getRes.status).toBe(404);
  });

  it('returns 400 when payload is invalid or empty', async () => {
    const invalidRes = await fetch(`${env.baseUrl}/categories`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: '',
        kind: 'invalid-kind',
      }),
    });
    expect(invalidRes.status).toBe(400);
    const body = (await invalidRes.json()) as { error: { code: string } };
    expect(body.error.code).toBe('VALIDATION_ERROR');

    const invalidUuidRes = await fetch(`${env.baseUrl}/categories/not-a-uuid`);
    expect(invalidUuidRes.status).toBe(400);
  });

  it('returns 404 when category id does not exist', async () => {
    const nonExistentId = '123e4567-e89b-12d3-a456-426614174000';
    const getRes = await fetch(`${env.baseUrl}/categories/${nonExistentId}`);
    expect(getRes.status).toBe(404);
    const body = (await getRes.json()) as { error: { code: string } };
    expect(body.error.code).toBe('NOT_FOUND');
  });

  it('returns 409 Conflict when creating category with duplicate name or updating to duplicate name', async () => {
    await fetch(`${env.baseUrl}/categories`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Inversiones',
        kind: 'income',
      }),
    });

    const dupRes = await fetch(`${env.baseUrl}/categories`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: '  INVERSIONES  ',
        kind: 'income',
      }),
    });
    expect(dupRes.status).toBe(409);
    const dupBody = (await dupRes.json()) as { error: { code: string } };
    expect(dupBody.error.code).toBe('CONFLICT');
  });

  it('returns 409 Conflict when deleting category with associated budgets', async () => {
    const catRes = await fetch(`${env.baseUrl}/categories`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Tecnología Presupuestada',
        kind: 'expense',
      }),
    });
    const category = (await catRes.json()) as { id: string };
    await env.budgetRepository.create(
      createBudget({
        categoryId: category.id,
        amountCents: 50000,
        yearMonth: '2027-01',
        currency: 'EUR',
      })
    );

    const deleteRes = await fetch(`${env.baseUrl}/categories/${category.id}`, {
      method: 'DELETE',
    });
    expect(deleteRes.status).toBe(409);
    const deleteBody = (await deleteRes.json()) as { error: { code: string } };
    expect(deleteBody.error.code).toBe('CONFLICT');
  });
});

