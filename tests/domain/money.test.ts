import { describe, expect, it } from 'vitest';
import {
  AmountCentsSchema,
  CurrencySchema,
  centsToDecimalString,
  decimalToCents,
  IsoDateSchema,
  YearMonthSchema,
} from '../../src/domain/money.js';

describe('Domain - Money', () => {
  describe('CurrencySchema', () => {
    it('debe aceptar y normalizar códigos de divisa de 3 letras a mayúsculas', () => {
      expect(CurrencySchema.parse('eur')).toBe('EUR');
      expect(CurrencySchema.parse('USD')).toBe('USD');
      expect(CurrencySchema.parse(' gbp ')).toBe('GBP');
    });

    it('debe rechazar cadenas que no sean códigos de divisa de 3 letras', () => {
      expect(() => CurrencySchema.parse('')).toThrow();
      expect(() => CurrencySchema.parse('EU')).toThrow();
      expect(() => CurrencySchema.parse('EURO')).toThrow();
      expect(() => CurrencySchema.parse('123')).toThrow();
    });
  });

  describe('AmountCentsSchema', () => {
    it('debe aceptar enteros positivos válidos en céntimos', () => {
      expect(AmountCentsSchema.parse(1)).toBe(1);
      expect(AmountCentsSchema.parse(100)).toBe(100);
      expect(AmountCentsSchema.parse(1999)).toBe(1999);
      expect(AmountCentsSchema.parse(Number.MAX_SAFE_INTEGER)).toBe(Number.MAX_SAFE_INTEGER);
    });

    it('debe rechazar 0, números negativos, decimales o valores no finitos', () => {
      expect(() => AmountCentsSchema.parse(0)).toThrow();
      expect(() => AmountCentsSchema.parse(-100)).toThrow();
      expect(() => AmountCentsSchema.parse(10.5)).toThrow();
      expect(() => AmountCentsSchema.parse(NaN)).toThrow();
      expect(() => AmountCentsSchema.parse(Infinity)).toThrow();
    });
  });

  describe('IsoDateSchema', () => {
    it('debe aceptar fechas de calendario válidas con formato YYYY-MM-DD', () => {
      expect(IsoDateSchema.parse('2026-03-15')).toBe('2026-03-15');
      expect(IsoDateSchema.parse('2024-02-29')).toBe('2024-02-29'); // Año bisiesto
    });

    it('debe rechazar fechas con formato incorrecto o días de calendario inexistentes', () => {
      expect(() => IsoDateSchema.parse('2026-02-29')).toThrow(); // No es bisiesto
      expect(() => IsoDateSchema.parse('2026-04-31')).toThrow(); // Abril tiene 30 días
      expect(() => IsoDateSchema.parse('2026/03/15')).toThrow();
      expect(() => IsoDateSchema.parse('15-03-2026')).toThrow();
      expect(() => IsoDateSchema.parse('invalid')).toThrow();
    });
  });

  describe('YearMonthSchema', () => {
    it('debe aceptar meses válidos con formato YYYY-MM', () => {
      expect(YearMonthSchema.parse('2026-01')).toBe('2026-01');
      expect(YearMonthSchema.parse('2026-12')).toBe('2026-12');
    });

    it('debe rechazar meses fuera de rango (00 o 13) o con formato inválido', () => {
      expect(() => YearMonthSchema.parse('2026-00')).toThrow();
      expect(() => YearMonthSchema.parse('2026-13')).toThrow();
      expect(() => YearMonthSchema.parse('2026-1')).toThrow();
      expect(() => YearMonthSchema.parse('2026/01')).toThrow();
    });
  });

  describe('decimalToCents', () => {
    it('debe convertir importes decimales a céntimos enteros sin perder precisión flotante', () => {
      expect(decimalToCents(19.99)).toBe(1999);
      expect(decimalToCents('19.99')).toBe(1999);
      expect(decimalToCents(0.01)).toBe(1);
      expect(decimalToCents('0.01')).toBe(1);
      expect(decimalToCents('12.3')).toBe(1230);
      expect(decimalToCents('100')).toBe(10000);
      expect(decimalToCents(100)).toBe(10000);
    });

    it('debe lanzar un error cuando el importe sea 0, negativo o con más de 2 decimales', () => {
      expect(() => decimalToCents(0)).toThrow();
      expect(() => decimalToCents(-19.99)).toThrow();
      expect(() => decimalToCents('19.999')).toThrow();
      expect(() => decimalToCents('abc')).toThrow();
      expect(() => decimalToCents(NaN)).toThrow();
    });
  });

  describe('centsToDecimalString', () => {
    it('debe formatear céntimos enteros a su representación decimal en formato texto', () => {
      expect(centsToDecimalString(1999)).toBe('19.99');
      expect(centsToDecimalString(1)).toBe('0.01');
      expect(centsToDecimalString(10000)).toBe('100.00');
    });

    it('debe lanzar un error si los céntimos de entrada son inválidos', () => {
      expect(() => centsToDecimalString(0)).toThrow();
      expect(() => centsToDecimalString(-100)).toThrow();
    });
  });
});
