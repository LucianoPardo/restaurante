import type { ColumnOptions } from 'typeorm';

// Los importes se guardan como DECIMAL(10,2): exactos y con 2 decimales.
// (FLOAT en MySQL solo guarda ~7 cifras: 123456.78 se convertía en 123457)
export const MAX_AMOUNT = 99_999_999.99;

export const MONEY_COLUMN: ColumnOptions = {
  type: 'decimal',
  precision: 10,
  scale: 2,
  // mysql2 devuelve los DECIMAL como texto ("1500.50") para no perder precisión:
  // al leerlos se pasan a number, que es lo que esperan la API y el frontend
  transformer: {
    to: (value?: number | null) => value,
    from: (value: string | null) => (value === null ? null : Number(value)),
  },
};
