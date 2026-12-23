import { describe, expect, it } from 'vitest';
import {
  createTransaction,
  TransactionSchema,
} from '../../src/domain/transaction.js';

describe('Domain - Transaction', () => {
  const validIncomeInput = {
    type: 'income' as const,
    amountCents: 250000,
    currency: 'EUR',
    description: 'Nómina mensual',
    category: 'Salario',
    occurredAt: '2026-03-01',
  };

  it('debe crear una transacción válida generando id, createdAt y subscriptionId nulo por defecto', () => {
    const transaction = createTransaction(validIncomeInput);

    expect(transaction.id).toBeDefined();
    expect(transaction.id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
    );
    expect(transaction.type).toBe('income');
    expect(transaction.amountCents).toBe(250000);
    expect(transaction.currency).toBe('EUR');
    expect(transaction.description).toBe('Nómina mensual');
    expect(transaction.category).toBe('Salario');
    expect(transaction.occurredAt).toBe('2026-03-01');
    expect(transaction.subscriptionId).toBeNull();
    expect(transaction.createdAt).toBeDefined();
    expect(new Date(transaction.createdAt).toISOString()).toBe(transaction.createdAt);
  });

  it('debe respetar id, subscriptionId y createdAt explícitos si se proporcionan', () => {
    const customId = 'b0e0083c-1b77-4be7-a9a3-d02f829ec97b';
    const subId = 'd8bc611c-6d9b-4ecf-a7bb-69b50dbd67d7';
    const createdAt = '2026-03-01T10:00:00.000Z';

    const transaction = createTransaction({
      ...validIncomeInput,
      id: customId,
      subscriptionId: subId,
      createdAt,
    });

    expect(transaction.id).toBe(customId);
    expect(transaction.subscriptionId).toBe(subId);
    expect(transaction.createdAt).toBe(createdAt);
  });

  it('debe limpiar espacios en blanco (trim) de descripción y categoría', () => {
    const transaction = createTransaction({
      ...validIncomeInput,
      description: '   Compra supermercado   ',
      category: '   Alimentación   ',
      currency: '  eur  ',
    });

    expect(transaction.description).toBe('Compra supermercado');
    expect(transaction.category).toBe('Alimentación');
    expect(transaction.currency).toBe('EUR');
  });

  it('debe rechazar una transacción con descripción vacía o de solo espacios', () => {
    expect(() =>
      createTransaction({
        ...validIncomeInput,
        description: '   ',
      })
    ).toThrow();
  });

  it('debe rechazar una transacción cuya descripción supere los 200 caracteres', () => {
    expect(() =>
      createTransaction({
        ...validIncomeInput,
        description: 'a'.repeat(201),
      })
    ).toThrow();
  });

  it('debe rechazar una categoría vacía o mayor a 60 caracteres', () => {
    expect(() =>
      createTransaction({
        ...validIncomeInput,
        category: '',
      })
    ).toThrow();

    expect(() =>
      createTransaction({
        ...validIncomeInput,
        category: 'c'.repeat(61),
      })
    ).toThrow();
  });

  it('debe rechazar un tipo de transacción que no sea income o expense', () => {
    expect(() =>
      createTransaction({
        ...validIncomeInput,
        // @ts-expect-error Tipo inválido intencionado para testing
        type: 'transfer',
      })
    ).toThrow();
  });

  it('debe rechazar un importe negativo o de cero céntimos', () => {
    expect(() =>
      createTransaction({
        ...validIncomeInput,
        amountCents: 0,
      })
    ).toThrow();

    expect(() =>
      createTransaction({
        ...validIncomeInput,
        amountCents: -500,
      })
    ).toThrow();
  });

  it('debe rechazar fechas inválidas en occurredAt', () => {
    expect(() =>
      createTransaction({
        ...validIncomeInput,
        occurredAt: '2026-02-29', // No bisiesto
      })
    ).toThrow();
  });

  it('debe rechazar subscriptionId o id que no cumplan formato UUID', () => {
    expect(() =>
      createTransaction({
        ...validIncomeInput,
        subscriptionId: 'not-a-uuid',
      })
    ).toThrow();

    expect(() =>
      createTransaction({
        ...validIncomeInput,
        id: '123',
      })
    ).toThrow();
  });

  it('debe validar directamente con TransactionSchema', () => {
    const valid = {
      id: 'b0e0083c-1b77-4be7-a9a3-d02f829ec97b',
      type: 'expense' as const,
      amountCents: 450,
      currency: 'EUR',
      description: 'Café',
      category: 'Ocio',
      occurredAt: '2026-03-02',
      subscriptionId: null,
      createdAt: '2026-03-02T08:30:00.000Z',
    };

    expect(TransactionSchema.parse(valid)).toEqual(valid);
  });
});
