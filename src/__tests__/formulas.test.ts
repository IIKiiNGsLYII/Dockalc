import { describe, expect, it } from 'vitest';
import { FORMULA_LIBRARY } from '@/components/calculator/VisualFormulaCheatSheetDialog';

const run = (id: string, vals: Record<string, number> = {}) => {
  const f = FORMULA_LIBRARY.find((x) => x.id === id);
  if (!f) throw new Error(`missing ${id}`);
  return f.calculate(vals);
};

describe('cheat sheet formulas', () => {
  it('insurance ratios and premium', () => {
    expect(run('loss-ratio').formattedResult).toBe('65.00%');
    expect(run('combined-ratio').formattedResult).toBe('93.00%');
    expect(run('rate-per-100').result).toBeCloseTo(1125);
    expect(run('break-even').formattedResult).toBe('400 units');
  });
  it('engineering and everyday', () => {
    expect(run('resistors-parallel').result).toBeCloseTo(68.75);
    expect(run('tip').result).toBeCloseTo(77.4);
    expect(run('unit-price', { P: 10, Q: 0 }).formattedResult).toBe('Undefined');
  });
  it('every formula has unique id and a finite default result', () => {
    expect(new Set(FORMULA_LIBRARY.map((f) => f.id)).size).toBe(FORMULA_LIBRARY.length);
    for (const f of FORMULA_LIBRARY) expect(Number.isFinite(f.calculate({}).result)).toBe(true);
  });
});

describe('insurance cheat sheet formulas', () => {
  it('matches the Finance tool math', () => {
    expect(run('pro-rata-refund').result).toBeCloseTo(604.93, 2);
    expect(run('short-rate-refund').result).toBeCloseTo(544.44, 1);
    expect(run('commission').result).toBeCloseTo(150);
    expect(run('monthly-installment').result).toBeCloseTo(105);
  });
});
