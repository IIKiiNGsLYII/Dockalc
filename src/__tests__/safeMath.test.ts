import { describe, expect, it } from 'vitest';
import { evalArithmetic } from '@/lib/safeMath';
import { evalFormula } from '@/lib/customFormula';

describe('evalArithmetic', () => {
  it('follows order of operations', () => {
    expect(evalArithmetic('2+3*4')).toBe(14);
    expect(evalArithmetic('(2+3)*4')).toBe(20);
    expect(evalArithmetic('2^3^2')).toBe(512);
    expect(evalArithmetic('-2^2')).toBe(-4);
    expect(evalArithmetic('8/(3-8/3)')).toBeCloseTo(24);
    expect(evalArithmetic('sqrt(16)+1e2')).toBe(104);
  });
  it('rejects anything that is not arithmetic', () => {
    for (const bad of ['', '2+', '(1', '1)', 'alert(1)', 'constructor', '2e', '1;2']) {
      expect(() => evalArithmetic(bad)).toThrow();
    }
  });
  it('powers key formulas', () => {
    expect(evalFormula('x * 245 / 365', 1200)).toBeCloseTo(805.479, 3);
    expect(evalFormula('x * 90%', 100)).toBeCloseTo(90);
    expect(evalFormula('2x + 1', -3)).toBe(-5);
    expect(evalFormula('√x', 9)).toBe(3);
  });
});
