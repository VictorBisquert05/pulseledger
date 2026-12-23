import { describe, expect, it } from 'vitest';
import {
  createSubscription,
  getMonthlyEquivalentCents,
  SubscriptionSchema,
} from '../../src/domain/subscription.js';

describe('Domain - Subscription', () => {
  const validSubscriptionInput = {
    name: 'Netflix Premium',
    amountCents: 1799,
    currency: 'EUR',
    category: 'Entretenimiento',
    billingCycle: 'monthly' as const,
    billingDay: 15,
    startDate: '2026-01-01',
  };

  it('debe crear una suscripción válida con valores por defecto (id, endDate null, status active)', () => {
    const subscription = createSubscription(validSubscriptionInput);

    expect(subscription.id).toBeDefined();
    expect(subscription.id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
    );
    expect(subscription.name).toBe('Netflix Premium');
    expect(subscription.amountCents).toBe(1799);
    expect(subscription.currency).toBe('EUR');
    expect(subscription.category).toBe('Entretenimiento');
    expect(subscription.billingCycle).toBe('monthly');
    expect(subscription.billingDay).toBe(15);
    expect(subscription.startDate).toBe('2026-01-01');
    expect(subscription.endDate).toBeNull();
    expect(subscription.status).toBe('active');
    expect(subscription.createdAt).toBeDefined();
  });

  it('debe respetar campos explícitos de id, endDate, status y createdAt', () => {
    const customId = 'b0e0083c-1b77-4be7-a9a3-d02f829ec97b';
    const endDate = '2026-12-31';
    const createdAt = '2026-01-01T00:00:00.000Z';

    const subscription = createSubscription({
      ...validSubscriptionInput,
      id: customId,
      endDate,
      status: 'paused',
      createdAt,
    });

    expect(subscription.id).toBe(customId);
    expect(subscription.endDate).toBe(endDate);
    expect(subscription.status).toBe('paused');
    expect(subscription.createdAt).toBe(createdAt);
  });

  it('debe rechazar una suscripción donde endDate sea anterior a startDate', () => {
    expect(() =>
      createSubscription({
        ...validSubscriptionInput,
        startDate: '2026-06-01',
        endDate: '2026-05-31',
      })
    ).toThrow();
  });

  it('debe rechazar billingDay fuera del rango 1..31', () => {
    expect(() =>
      createSubscription({
        ...validSubscriptionInput,
        billingDay: 0,
      })
    ).toThrow();

    expect(() =>
      createSubscription({
        ...validSubscriptionInput,
        billingDay: 32,
      })
    ).toThrow();
  });

  it('debe rechazar nombres o categorías vacíos o demasiado largos', () => {
    expect(() =>
      createSubscription({
        ...validSubscriptionInput,
        name: '',
      })
    ).toThrow();

    expect(() =>
      createSubscription({
        ...validSubscriptionInput,
        category: 'a'.repeat(61),
      })
    ).toThrow();
  });

  describe('getMonthlyEquivalentCents', () => {
    it('debe retornar el importe íntegro para suscripciones mensuales activas', () => {
      const sub = createSubscription({
        ...validSubscriptionInput,
        billingCycle: 'monthly',
        amountCents: 1500,
      });

      expect(getMonthlyEquivalentCents(sub)).toBe(1500);
    });

    it('debe calcular correctamente el equivalente mensual redondeado para suscripciones anuales activas', () => {
      const sub = createSubscription({
        ...validSubscriptionInput,
        billingCycle: 'yearly',
        amountCents: 12000, // 120.00 EUR al año -> 10.00 EUR/mes (1000 céntimos)
      });

      expect(getMonthlyEquivalentCents(sub)).toBe(1000);

      const subWithRounding = createSubscription({
        ...validSubscriptionInput,
        billingCycle: 'yearly',
        amountCents: 10000, // 100.00 EUR / 12 = 833.333... -> 833 céntimos
      });

      expect(getMonthlyEquivalentCents(subWithRounding)).toBe(833);
    });

    it('debe retornar 0 si la suscripción está pausada o cancelada', () => {
      const pausedSub = createSubscription({
        ...validSubscriptionInput,
        status: 'paused',
        amountCents: 2000,
      });

      const cancelledSub = createSubscription({
        ...validSubscriptionInput,
        status: 'cancelled',
        amountCents: 2000,
      });

      expect(getMonthlyEquivalentCents(pausedSub)).toBe(0);
      expect(getMonthlyEquivalentCents(cancelledSub)).toBe(0);
    });
  });

  it('debe validar correctamente con SubscriptionSchema directamente', () => {
    const valid = {
      id: 'b0e0083c-1b77-4be7-a9a3-d02f829ec97b',
      name: 'Gym',
      amountCents: 4500,
      currency: 'EUR',
      category: 'Salud',
      billingCycle: 'monthly' as const,
      billingDay: 1,
      startDate: '2026-01-01',
      endDate: null,
      status: 'active' as const,
      createdAt: '2026-01-01T10:00:00.000Z',
    };

    expect(SubscriptionSchema.parse(valid)).toEqual(valid);
  });
});
