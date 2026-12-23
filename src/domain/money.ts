import { z } from 'zod';

export const CurrencySchema = z
  .string()
  .trim()
  .transform((val) => val.toUpperCase())
  .refine((val) => /^[A-Z]{3}$/.test(val), {
    message: 'La divisa debe ser un código ISO 4217 de 3 letras (ej. EUR, USD).',
  });

export type Currency = z.infer<typeof CurrencySchema>;

export const AmountCentsSchema = z
  .number()
  .int('El importe en céntimos debe ser un número entero.')
  .positive('El importe en céntimos debe ser mayor que 0.')
  .max(Number.MAX_SAFE_INTEGER, 'El importe excede el límite máximo seguro.');

export type AmountCents = z.infer<typeof AmountCentsSchema>;

export const IsoDateSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'La fecha debe tener formato YYYY-MM-DD.',
  })
  .refine(
    (dateStr) => {
      const parts = dateStr.split('-').map(Number);
      const year = parts[0]!;
      const month = parts[1]!;
      const day = parts[2]!;
      const date = new Date(Date.UTC(year, month - 1, day));
      return (
        date.getUTCFullYear() === year &&
        date.getUTCMonth() === month - 1 &&
        date.getUTCDate() === day
      );
    },
    { message: 'La fecha YYYY-MM-DD no corresponde a un día de calendario válido.' }
  );

export type IsoDate = z.infer<typeof IsoDateSchema>;

export const YearMonthSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/, {
    message: 'El mes debe tener el formato YYYY-MM con un mes válido (01-12).',
  });

export type YearMonth = z.infer<typeof YearMonthSchema>;

/**
 * Convierte una cantidad decimal (number o string) a céntimos enteros sin sufrir
 * imprecisiones de coma flotante (ej. 19.99 * 100 -> 1998.9999999999998).
 */
export function decimalToCents(amount: number | string): number {
  if (typeof amount === 'number') {
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new Error('El importe decimal debe ser un número finito positivo mayor a 0.');
    }
    // Si se pasa un number con notación científica o más de 2 decimales, toString() + regex lo detectará
    amount = amount.toString();
  }

  const trimmed = amount.trim();
  const match = /^\d+(\.\d{1,2})?$/.exec(trimmed);

  if (!match) {
    throw new Error(
      'El importe decimal debe ser una cantidad positiva válida con un máximo de 2 decimales.'
    );
  }

  const [intPart = '0', decPart = ''] = trimmed.split('.');
  const paddedDec = decPart.padEnd(2, '0');

  const cents = parseInt(intPart, 10) * 100 + parseInt(paddedDec, 10);

  if (cents <= 0) {
    throw new Error('El importe en céntimos debe ser mayor a 0.');
  }

  if (!Number.isSafeInteger(cents)) {
    throw new Error('El importe resultante excede el límite máximo entero seguro.');
  }

  return cents;
}

/**
 * Formatea céntimos enteros a su representación decimal en cadena ("12.34").
 */
export function centsToDecimalString(cents: number): string {
  const validatedCents = AmountCentsSchema.parse(cents);
  const intPart = Math.floor(validatedCents / 100).toString();
  const decPart = (validatedCents % 100).toString().padStart(2, '0');
  return `${intPart}.${decPart}`;
}
