// Brute-force solver for the 24 game: combine any two numbers until one is left.
// Returns a fully bracketed expression using × and ÷, or null when the hand can't make 24.
export function solve24(cards: number[], target = 24): string | null {
  const go = (items: { v: number; e: string }[]): string | null => {
    if (items.length === 1) return Math.abs(items[0].v - target) < 1e-9 ? items[0].e : null;
    for (let i = 0; i < items.length; i++) {
      for (let j = 0; j < items.length; j++) {
        if (i === j) continue;
        const a = items[i];
        const b = items[j];
        const rest = items.filter((_, k) => k !== i && k !== j);
        const options = [
          { v: a.v + b.v, e: `(${a.e} + ${b.e})` },
          { v: a.v - b.v, e: `(${a.e} - ${b.e})` },
          { v: a.v * b.v, e: `(${a.e} × ${b.e})` },
          ...(b.v !== 0 ? [{ v: a.v / b.v, e: `(${a.e} ÷ ${b.e})` }] : []),
        ];
        for (const o of options) {
          const found = go([...rest, o]);
          if (found) return found;
        }
      }
    }
    return null;
  };
  const res = go(cards.map((c) => ({ v: c, e: String(c) })));
  return res ? res.replace(/^\((.*)\)$/, '$1') : null;
}

// First step of a solution, e.g. "8 - 4", for the Hint button.
export function hint24(cards: number[]): string | null {
  const sol = solve24(cards);
  const m = sol?.match(/\((\d+ [-+×÷] \d+)\)/) ?? sol?.match(/^(\d+ [-+×÷] \d+)$/);
  return m ? m[1] : null;
}

// Random hand of four cards 1–9 that has at least one solution.
export function randomSolvableHand(): number[] {
  for (;;) {
    const hand = Array.from({ length: 4 }, () => 1 + Math.floor(Math.random() * 9));
    if (solve24(hand)) return hand;
  }
}
