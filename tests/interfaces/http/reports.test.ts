import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { TransactionRepository } from '../../../src/application/ports/index.js';
import { createApp } from '../../../src/interfaces/http/app.js';
import { createTestApp, TestAppEnvironment } from './test-app-helper.js';

interface MonthlyBalanceResponse {
  yearMonth: string;
  currency: string;
  totalIncomeCents: number;
  totalExpenseCents: number;
  netBalanceCents: number;
  transactionCount: number;
  incomeCount: number;
  expenseCount: number;
}

interface ErrorResponse {
  error: {
    code: string;
    message: string;
    details?: Array<{ path: string; message: string }>;
  };
}

describe('Reports API Integration & Error Formatting', () => {
  let env: TestAppEnvironment;

  beforeAll(async () => {
    env = await createTestApp();

    const seeds = [
      {
        type: 'income',
        amountCents: 250000,
        currency: 'EUR',
        description: 'Nómina junio',
        category: 'Trabajo',
        occurredAt: '2026-06-01',
      },
      {
        type: 'expense',
        amountCents: 85000,
        currency: 'EUR',
        description: 'Alquiler junio',
        category: 'Vivienda',
        occurredAt: '2026-06-05',
      },
      {
        type: 'expense',
        amountCents: 15000,
        currency: 'EUR',
        description: 'Compra junio',
        category: 'Alimentación',
        occurredAt: '2026-06-12',
      },
      {
        type: 'income',
        amountCents: 50000,
        currency: 'USD',
        description: 'Freelance USD',
        category: 'Trabajo',
        occurredAt: '2026-06-20',
      },
      {
        type: 'income',
        amountCents: 10000,
        currency: 'EUR',
        description: 'Reembolso julio',
        category: 'Otros',
        occurredAt: '2026-07-02',
      },
      {
        type: 'expense',
        amountCents: 35000,
        currency: 'EUR',
        description: 'Reparación julio',
        category: 'Hogar',
        occurredAt: '2026-07-10',
      },
    ];

    for (const tx of seeds) {
      const res = await fetch(`${env.baseUrl}/transactions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(tx),
      });
      expect(res.status).toBe(201);
    }
  });

  afterAll(async () => {
    await env.cleanup();
  });

  it('calculates positive monthly balance isolated by currency and month', async () => {
    const res = await fetch(`${env.baseUrl}/reports/monthly-balance?yearMonth=2026-06&currency=eur`);
    expect(res.status).toBe(200);

    const body = (await res.json()) as MonthlyBalanceResponse;
    expect(body).toEqual({
      yearMonth: '2026-06',
      currency: 'EUR',
      totalIncomeCents: 250000,
      totalExpenseCents: 100000,
      netBalanceCents: 150000,
      transactionCount: 3,
      incomeCount: 1,
      expenseCount: 2,
    });
  });

  it('calculates negative monthly balance when expenses exceed income', async () => {
    const res = await fetch(`${env.baseUrl}/reports/monthly-balance?yearMonth=2026-07&currency=EUR`);
    expect(res.status).toBe(200);

    const body = (await res.json()) as MonthlyBalanceResponse;
    expect(body).toEqual({
      yearMonth: '2026-07',
      currency: 'EUR',
      totalIncomeCents: 10000,
      totalExpenseCents: 35000,
      netBalanceCents: -25000,
      transactionCount: 2,
      incomeCount: 1,
      expenseCount: 1,
    });
  });

  it('returns zeroed balance for a month without transactions', async () => {
    const res = await fetch(`${env.baseUrl}/reports/monthly-balance?yearMonth=2026-01&currency=EUR`);
    expect(res.status).toBe(200);

    const body = (await res.json()) as MonthlyBalanceResponse;
    expect(body).toEqual({
      yearMonth: '2026-01',
      currency: 'EUR',
      totalIncomeCents: 0,
      totalExpenseCents: 0,
      netBalanceCents: 0,
      transactionCount: 0,
      incomeCount: 0,
      expenseCount: 0,
    });
  });

  it('returns 400 when yearMonth or currency query params are missing or invalid', async () => {
    const missingRes = await fetch(`${env.baseUrl}/reports/monthly-balance`);
    expect(missingRes.status).toBe(400);
    const missingBody = (await missingRes.json()) as ErrorResponse;
    expect(missingBody.error.code).toBe('VALIDATION_ERROR');
    expect(Array.isArray(missingBody.error.details)).toBe(true);

    const invalidRes = await fetch(
      `${env.baseUrl}/reports/monthly-balance?yearMonth=2026-13&currency=EURO`
    );
    expect(invalidRes.status).toBe(400);
    const invalidBody = (await invalidRes.json()) as ErrorResponse;
    expect(invalidBody.error.code).toBe('VALIDATION_ERROR');
    expect(invalidBody.error.details?.length).toBeGreaterThanOrEqual(2);
  });

  it('returns uniform 404 JSON error for unknown routes', async () => {
    const res = await fetch(`${env.baseUrl}/unknown-route`);
    expect(res.status).toBe(404);
    const body = (await res.json()) as ErrorResponse;
    expect(body.error.code).toBe('NOT_FOUND');
    expect(typeof body.error.message).toBe('string');
  });

  it('returns controlled 500 JSON error without leaking internals when repository fails', async () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const failingRepo: TransactionRepository = {
      create: async () => {
        throw new Error('DB_SECRET_CONNECTION_STRING_LEAK');
      },
      findById: async () => null,
      findAll: async () => {
        throw new Error('DB_SECRET_CONNECTION_STRING_LEAK');
      },
      update: async () => null,
      delete: async () => false,
    };

    const faultyApp = createApp({ transactionRepository: failingRepo });
    const server = await new Promise<Server>((resolve) => {
      const srv = faultyApp.listen(0, () => resolve(srv));
    });
    const address = server.address() as AddressInfo;

    try {
      const res = await fetch(
        `http://127.0.0.1:${address.port}/reports/monthly-balance?yearMonth=2026-06&currency=EUR`
      );
      expect(res.status).toBe(500);
      const body = (await res.json()) as ErrorResponse;
      expect(body).toEqual({
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Error interno del servidor.',
        },
      });
    } finally {
      consoleErrorSpy.mockRestore();
      await new Promise<void>((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      });
    }
  });
});
