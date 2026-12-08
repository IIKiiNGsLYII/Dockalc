import { describe, expect, it } from 'vitest';
import { hint24, randomSolvableHand, solve24 } from '@/lib/target24';

const evalExpr = (e: string) => Function(`return (${e.replace(/×/g, '*').replace(/÷/g, '/')})`)();

describe('target 24 solver', () => {
  it('solves known hands and the answer really is 24', () => {
    for (const h of [[1, 3, 4, 6], [3, 3, 8, 8], [1, 5, 5, 5], [4, 4, 6, 8]]) {
      const s = solve24(h);
      expect(s).not.toBeNull();
      expect(evalExpr(s as string)).toBeCloseTo(24);
    }
  });
  it('rejects an impossible hand', () => {
    expect(solve24([1, 1, 1, 1])).toBeNull();
  });
  it('random hands are solvable and hints are a two-number step', () => {
    for (let i = 0; i < 20; i++) {
      const h = randomSolvableHand();
      expect(solve24(h)).not.toBeNull();
      expect(hint24(h)).toMatch(/^\d+ [-+×÷] \d+$/);
    }
  });
});
