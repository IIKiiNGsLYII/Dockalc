// Tiny arithmetic parser so user-typed formulas never run as code.
// Supports numbers (incl. 1e5), + - * / ** ^, unary minus, brackets and sqrt(...).

export function evalArithmetic(expr: string): number {
  const s = expr.replace(/\s+/g, '').replace(/\*\*/g, '^');
  let i = 0;

  const fail = (): never => {
    throw new Error('Check the brackets and operators');
  };

  const peek = () => s[i];

  function number(): number {
    const m = /^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/i.exec(s.slice(i));
    if (!m) return fail();
    i += m[0].length;
    return Number(m[0]);
  }

  function primary(): number {
    if (peek() === '(') {
      i++;
      const v = sum();
      if (peek() !== ')') fail();
      i++;
      return v;
    }
    if (s.startsWith('sqrt(', i)) {
      i += 4;
      return Math.sqrt(primary());
    }
    return number();
  }

  function unary(): number {
    if (peek() === '-') {
      i++;
      return -unary();
    }
    if (peek() === '+') {
      i++;
      return unary();
    }
    return power();
  }

  function power(): number {
    const base = primary();
    if (peek() === '^') {
      i++;
      return base ** unary(); // right-associative, allows 2^-1
    }
    return base;
  }

  function product(): number {
    let v = unary();
    while (peek() === '*' || peek() === '/') {
      const op = s[i++];
      const r = unary();
      v = op === '*' ? v * r : v / r;
    }
    return v;
  }

  function sum(): number {
    let v = product();
    while (peek() === '+' || peek() === '-') {
      const op = s[i++];
      const r = product();
      v = op === '+' ? v + r : v - r;
    }
    return v;
  }

  if (!s) fail();
  const result = sum();
  if (i !== s.length) fail();
  return result;
}
