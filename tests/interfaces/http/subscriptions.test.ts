import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestApp, TestAppEnvironment } from './test-app-helper.js';

describe('Subscriptions API Integration', () => {
  let env: TestAppEnvironment;

  beforeAll(async () => {
    env = await createTestApp();
  });

  afterAll(async () => {
    await env.cleanup();
  });

  it('creates and retrieves a subscription successfully (POST & GET /subscriptions/:id)', async () => {
    const payload = {
      name: 'Spotify Premium',
      amountCents: 999,
      currency: 'EUR',
      category: 'Música',
      billingCycle: 'monthly',
      billingDay: 15,
      startDate: '2026-01-01',
    };

    const createRes = await fetch(`${env.baseUrl}/subscriptions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    expect(createRes.status).toBe(201);
    const created = (await createRes.json()) as {
      id: string;
      name: string;
      amountCents: number;
      status: string;
    };
    expect(created.id).toBeDefined();
    expect(created.name).toBe('Spotify Premium');
    expect(created.amountCents).toBe(999);
    expect(created.status).toBe('active');

    const getRes = await fetch(`${env.baseUrl}/subscriptions/${created.id}`);
    expect(getRes.status).toBe(200);
    const fetched = (await getRes.json()) as { id: string };
    expect(fetched.id).toBe(created.id);
  });

  it('filters subscriptions by status, billingCycle, and category', async () => {
    await fetch(`${env.baseUrl}/subscriptions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Gimnasio',
        amountCents: 4500,
        currency: 'EUR',
        category: 'Salud',
        billingCycle: 'monthly',
        billingDay: 1,
        startDate: '2026-01-01',
        status: 'active',
      }),
    });

    await fetch(`${env.baseUrl}/subscriptions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Dominio Web',
        amountCents: 1500,
        currency: 'EUR',
        category: 'Tecnología',
        billingCycle: 'yearly',
        billingDay: 10,
        startDate: '2025-05-10',
        status: 'paused',
      }),
    });

    const activeRes = await fetch(`${env.baseUrl}/subscriptions?status=active`);
    const activeList = (await activeRes.json()) as Array<{ status: string }>;
    expect(activeList.every((s) => s.status === 'active')).toBe(true);

    const yearlyRes = await fetch(`${env.baseUrl}/subscriptions?billingCycle=yearly`);
    const yearlyList = (await yearlyRes.json()) as Array<{ billingCycle: string }>;
    expect(yearlyList.length).toBe(1);
    expect(yearlyList[0]!.billingCycle).toBe('yearly');

    const catRes = await fetch(`${env.baseUrl}/subscriptions?category=Salud`);
    const catList = (await catRes.json()) as Array<{ category: string }>;
    expect(catList.length).toBe(1);
    expect(catList[0]!.category).toBe('Salud');
  });

  it('updates and deletes a subscription successfully (PATCH & DELETE /subscriptions/:id)', async () => {
    const createRes = await fetch(`${env.baseUrl}/subscriptions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'iCloud Storage',
        amountCents: 299,
        currency: 'EUR',
        category: 'Tecnología',
        billingCycle: 'monthly',
        billingDay: 5,
        startDate: '2026-02-01',
      }),
    });
    const created = (await createRes.json()) as { id: string };

    const patchRes = await fetch(`${env.baseUrl}/subscriptions/${created.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'paused', amountCents: 399 }),
    });
    expect(patchRes.status).toBe(200);
    const patched = (await patchRes.json()) as { status: string; amountCents: number };
    expect(patched.status).toBe('paused');
    expect(patched.amountCents).toBe(399);

    const deleteRes = await fetch(`${env.baseUrl}/subscriptions/${created.id}`, {
      method: 'DELETE',
    });
    expect(deleteRes.status).toBe(204);

    const getRes = await fetch(`${env.baseUrl}/subscriptions/${created.id}`);
    expect(getRes.status).toBe(404);
  });

  it('returns 400 when creating or updating subscription with invalid payload or endDate < startDate', async () => {
    const invalidDatesRes = await fetch(`${env.baseUrl}/subscriptions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Servicio Invalido',
        amountCents: 1000,
        currency: 'EUR',
        category: 'Varios',
        billingCycle: 'monthly',
        billingDay: 1,
        startDate: '2026-06-01',
        endDate: '2026-05-01',
      }),
    });

    expect(invalidDatesRes.status).toBe(400);
    const body = (await invalidDatesRes.json()) as { error: { code: string } };
    expect(body.error.code).toBe('VALIDATION_ERROR');

    const invalidUuidRes = await fetch(`${env.baseUrl}/subscriptions/invalid-uuid`);
    expect(invalidUuidRes.status).toBe(400);

    // PATCH con endDate < startDate existente
    const validRes = await fetch(`${env.baseUrl}/subscriptions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Suscripción Temporal',
        amountCents: 1000,
        currency: 'EUR',
        category: 'Varios',
        billingCycle: 'monthly',
        billingDay: 1,
        startDate: '2026-06-01',
      }),
    });
    const validSub = (await validRes.json()) as { id: string };

    const invalidPatchRes = await fetch(`${env.baseUrl}/subscriptions/${validSub.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ endDate: '2026-05-01' }),
    });
    expect(invalidPatchRes.status).toBe(400);
    const invalidPatchBody = (await invalidPatchRes.json()) as { error: { code: string } };
    expect(invalidPatchBody.error.code).toBe('VALIDATION_ERROR');
  });

  it('returns 404 when subscription id does not exist', async () => {
    const nonExistentId = '123e4567-e89b-12d3-a456-426614174000';

    const getRes = await fetch(`${env.baseUrl}/subscriptions/${nonExistentId}`);
    expect(getRes.status).toBe(404);
    const body = (await getRes.json()) as { error: { code: string } };
    expect(body.error.code).toBe('NOT_FOUND');
  });
});
