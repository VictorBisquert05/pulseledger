import { describe, expect, it } from 'vitest';
import {
  CategoryKindSchema,
  CategorySchema,
  createCategory,
  HexColorSchema,
  normalizeCategoryName,
} from '../../src/domain/category.js';

describe('normalizeCategoryName', () => {
  it('elimina espacios sobrantes y convierte a minúsculas', () => {
    expect(normalizeCategoryName('   Supermercado   ')).toBe('supermercado');
    expect(normalizeCategoryName('ALIMENTACIÓN Y BEBIDAS')).toBe('alimentación y bebidas');
  });

  it('colapsa múltiples espacios internos a un solo espacio', () => {
    expect(normalizeCategoryName('  Gastos    de    Viaje  ')).toBe('gastos de viaje');
  });
});

describe('Category Schemas', () => {
  it('valida tipos de categoría (CategoryKindSchema)', () => {
    expect(CategoryKindSchema.parse('expense')).toBe('expense');
    expect(CategoryKindSchema.parse('income')).toBe('income');
    expect(CategoryKindSchema.parse('both')).toBe('both');
    expect(() => CategoryKindSchema.parse('invalid')).toThrow();
  });

  it('valida colores hexadecimales válidos e inválidos', () => {
    expect(HexColorSchema.parse('#FF5733')).toBe('#FF5733');
    expect(HexColorSchema.parse('#abcdef')).toBe('#abcdef');
    expect(() => HexColorSchema.parse('red')).toThrow();
    expect(() => HexColorSchema.parse('#FFF')).toThrow();
    expect(() => HexColorSchema.parse('#GGGGGG')).toThrow();
  });

  it('falla si CategorySchema recibe un UUID inválido o nombres vacíos', () => {
    expect(() =>
      CategorySchema.parse({
        id: 'no-es-uuid',
        name: 'Válido',
        normalizedName: 'válido',
        kind: 'expense',
        color: null,
        createdAt: new Date().toISOString(),
      })
    ).toThrow();

    expect(() =>
      CategorySchema.parse({
        id: '9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d',
        name: '   ',
        normalizedName: '   ',
        kind: 'expense',
        color: null,
        createdAt: new Date().toISOString(),
      })
    ).toThrow();
  });
});

describe('createCategory factory', () => {
  it('crea una categoría con valores por defecto (expense, color null, id y createdAt autogenerados)', () => {
    const category = createCategory({
      name: '  Ocio y Restaurantes  ',
    });

    expect(category.name).toBe('Ocio y Restaurantes');
    expect(category.normalizedName).toBe('ocio y restaurantes');
    expect(category.kind).toBe('expense');
    expect(category.color).toBeNull();
    expect(category.id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
    );
    expect(new Date(category.createdAt).toString()).not.toBe('Invalid Date');
  });

  it('permite especificar id, kind, color y createdAt explícitamente', () => {
    const customId = '9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d';
    const customDate = '2026-01-15T10:00:00.000Z';

    const category = createCategory({
      id: customId,
      name: 'Nómina',
      kind: 'income',
      color: '#00AA55',
      createdAt: customDate,
    });

    expect(category.id).toBe(customId);
    expect(category.name).toBe('Nómina');
    expect(category.normalizedName).toBe('nómina');
    expect(category.kind).toBe('income');
    expect(category.color).toBe('#00AA55');
    expect(category.createdAt).toBe(customDate);
  });

  it('falla si el nombre supera los 60 caracteres', () => {
    expect(() =>
      createCategory({
        name: 'A'.repeat(61),
      })
    ).toThrow(/no puede superar los 60 caracteres/);
  });

  it('falla si el color no es un formato hex de 6 caracteres válido', () => {
    expect(() =>
      createCategory({
        name: 'Inversiones',
        color: '#123',
      })
    ).toThrow(/código hexadecimal válido/);
  });
});
