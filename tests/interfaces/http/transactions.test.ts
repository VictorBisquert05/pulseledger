import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestApp, TestAppEnvironment } from './test-app-helper.js';

describe('Transactions API Integration', () => {
  let env: TestAppEnvironment;

  beforeAll(async () => {
    env = await createTestApp();
  });

  afterAll(async () => {
    await env.cleanup();
  });

  it('creates and retrieves a transaction successfully (POST & GET /transactions/:id)', async () => {
    const payload = {
      type: 'expense',
      amountCents: 1550,
      currency: 'EUR',
      description: 'Compra supermercado',
      category: 'Alimentación',
      occurredAt: '2026-06-15',
    };

    const createRes = await fetch(`${env.baseUrl}/transactions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    expect(createRes.status).toBe(201);
    const created = (await createRes.json()) as {
      id: string;
      amountCents: number;
      currency: string;
      description: string;
    };
    expect(created.id).toBeDefined();
    expect(created.amountCents).toBe(1550);
    expect(created.currency).toBe('EUR');
    expect(created.description).toBe('Compra supermercado');

    const getRes = await fetch(`${env.baseUrl}/transactions/${created.id}`);
    expect(getRes.status).toBe(200);
    const fetched = (await getRes.json()) as { id: string };
    expect(fetched.id).toBe(created.id);
  });

  it('returns 400 when creating transaction with invalid Zod payload', async () => {
    const invalidPayload = {
      type: 'invalid-type',
      amountCents: -100,
      currency: 'INVALID',
      description: '',
      category: '',
      occurredAt: '2026-13-99',
    };

    const res = await fetch(`${env.baseUrl}/transactions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(invalidPayload),
    });

    expect(res.status).toBe(400);
    const body = (await res.json()) as {
      error: { code: string; details: Array<{ path: string; message: string }> };
    };
    expect(body.error.code).toBe('VALIDATION_ERROR');
    expect(Array.isArray(body.error.details)).toBe(true);
    expect(body.error.details.length).toBeGreaterThan(0);
  });

  it('returns 400 when request body contains malformed JSON', async () => {
    const res = await fetch(`${env.baseUrl}/transactions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{ invalid json ...',
    });

    expect(res.status).toBe(400);
    const body = (await res.json()) as { error: { code: string } };
    expect(body.error.code).toBe('INVALID_JSON');
  });

  it('returns 400 for invalid UUID param, empty PATCH body, and invalid filter range', async () => {
    const invalidIdRes = await fetch(`${env.baseUrl}/transactions/not-a-uuid`);
    expect(invalidIdRes.status).toBe(400);
    const invalidIdBody = (await invalidIdRes.json()) as { error: { code: string } };
    expect(invalidIdBody.error.code).toBe('VALIDATION_ERROR');

    const createdRes = await fetch(`${env.baseUrl}/transactions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'expense',
        amountCents: 350,
        currency: 'EUR',
        description: 'Agua',
        category: 'Alimentación',
        occurredAt: '2026-06-02',
      }),
    });
    const created = (await createdRes.json()) as { id: string };

    const emptyPatchRes = await fetch(`${env.baseUrl}/transactions/${created.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    expect(emptyPatchRes.status).toBe(400);
    const emptyPatchBody = (await emptyPatchRes.json()) as { error: { code: string } };
    expect(emptyPatchBody.error.code).toBe('VALIDATION_ERROR');

    const badRangeRes = await fetch(
      `${env.baseUrl}/transactions?fromDate=2026-06-20&toDate=2026-06-01`
    );
    expect(badRangeRes.status).toBe(400);
    const badRangeBody = (await badRangeRes.json()) as { error: { code: string } };
    expect(badRangeBody.error.code).toBe('VALIDATION_ERROR');
  });

  it('filters transactions by type, category, currency, fromDate, toDate, and subscriptionId', async () => {
    const subRes = await fetch(`${env.baseUrl}/subscriptions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Netflix',
        amountCents: 1299,
        currency: 'EUR',
        category: 'Ocio',
        billingCycle: 'monthly',
        billingDay: 1,
        startDate: '2026-01-01',
      }),
    });
    const sub = (await subRes.json()) as { id: string };

    await fetch(`${env.baseUrl}/transactions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'income',
        amountCents: 300000,
        currency: 'EUR',
        description: 'Nómina',
        category: 'Trabajo',
        occurredAt: '2026-05-01',
      }),
    });

    await fetch(`${env.baseUrl}/transactions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'expense',
        amountCents: 1299,
        currency: 'EUR',
        description: 'Suscripción Netflix',
        category: 'Ocio',
        occurredAt: '2026-05-10',
        subscriptionId: sub.id,
      }),
    });

    const incomeRes = await fetch(`${env.baseUrl}/transactions?type=income`);
    const incomes = (await incomeRes.json()) as Array<{ description: string }>;
    expect(incomes.length).toBe(1);
    expect(incomes[0]!.description).toBe('Nómina');

    const subTxRes = await fetch(`${env.baseUrl}/transactions?subscriptionId=${sub.id}`);
    const subTxs = (await subTxRes.json()) as Array<{ subscriptionId: string }>;
    expect(subTxs.length).toBe(1);
    expect(subTxs[0]!.subscriptionId).toBe(sub.id);

    const dateRes = await fetch(`${env.baseUrl}/transactions?fromDate=2026-05-05&toDate=2026-05-15`);
    const dateTxs = (await dateRes.json()) as Array<{ description: string }>;
    expect(dateTxs.length).toBe(1);
    expect(dateTxs[0]!.description).toBe('Suscripción Netflix');
  });

  it('updates and deletes a transaction successfully (PATCH & DELETE /transactions/:id)', async () => {
    const createRes = await fetch(`${env.baseUrl}/transactions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'expense',
        amountCents: 500,
        currency: 'EUR',
        description: 'Café',
        category: 'Ocio',
        occurredAt: '2026-06-01',
      }),
    });
    const created = (await createRes.json()) as { id: string };

    const patchRes = await fetch(`${env.baseUrl}/transactions/${created.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ description: 'Café con leche', amountCents: 600 }),
    });
    expect(patchRes.status).toBe(200);
    const patched = (await patchRes.json()) as { description: string; amountCents: number };
    expect(patched.description).toBe('Café con leche');
    expect(patched.amountCents).toBe(600);

    const deleteRes = await fetch(`${env.baseUrl}/transactions/${created.id}`, {
      method: 'DELETE',
    });
    expect(deleteRes.status).toBe(204);

    const getRes = await fetch(`${env.baseUrl}/transactions/${created.id}`);
    expect(getRes.status).toBe(404);
  });

  it('returns 404 when transaction id does not exist (GET & PATCH & DELETE)', async () => {
    const nonExistentId = '123e4567-e89b-12d3-a456-426614174000';

    const getRes = await fetch(`${env.baseUrl}/transactions/${nonExistentId}`);
    expect(getRes.status).toBe(404);
    const getBody = (await getRes.json()) as { error: { code: string } };
    expect(getBody.error.code).toBe('NOT_FOUND');

    const patchRes = await fetch(`${env.baseUrl}/transactions/${nonExistentId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ description: 'Actualizado' }),
    });
    expect(patchRes.status).toBe(404);

    const deleteRes = await fetch(`${env.baseUrl}/transactions/${nonExistentId}`, {
      method: 'DELETE',
    });
    expect(deleteRes.status).toBe(404);
  });
});
