import type { CustomButtonConfig } from '@/types/calculator';

// Programmable-key math shared by the keypad, the Program window's "Try it" box and the Keys tab.

/**
 * Evaluates a key formula where x is the number on the display.
 * Accepts + - * / × ÷ − ( ) ^ % (5% = 0.05), sqrt or √, and implied multiply (2x, 3(x+1)).
 * Throws on anything else, so only plain arithmetic ever runs.
 */
export function evalFormula(formula: string, x: number): number {
  let f = formula
    .toLowerCase()
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/√/g, 'sqrt')
    .replace(/\s+/g, '');
  if (!f) throw new Error('Formula is empty');
  f = f.replace(/x/g, `(${x})`).replace(/(\d|\))(\(|sqrt)/g, '$1*$2').replace(/\)(\d)/g, ')*$1');
  f = f.replace(/(\d+(?:\.\d+)?)%/g, '($1/100)');
  if (!/^[0-9+\-*/().^e]*$/.test(f.replace(/sqrt/g, ''))) throw new Error('Only numbers, x, + − × ÷ ( ) ^ % and √ are allowed');
  f = f.replace(/\^/g, '**').replace(/sqrt/g, 'Math.sqrt');
  let out: unknown;
  try {
    out = Function(`"use strict"; return (${f})`)();
  } catch {
    throw new Error('Check the brackets and operators');
  }
  const n = Number(out);
  if (!Number.isFinite(n)) throw new Error('The answer is not a number');
  return n;
}

/** What the key would turn x into (null for keys that don't take the display value). */
export function previewKey(actionType: CustomButtonConfig['actionType'], value: string, x: number): number | null {
  const v = Number(value);
  switch (actionType) {
    case 'tax':
    case 'tip':
      return x * (1 + v / 100);
    case 'multiplier':
      return x * v;
    case 'formula':
      return evalFormula(value, x);
    default:
      return null;
  }
}

const UNARY_NAMES: Record<string, string> = { '1/x': 'Reciprocal (1 ÷ x)', sqr: 'Square (x²)', '√x': 'Square root (√x)' };

/** Plain-words summary of what a programmed key does. */
export function describeKey(c: CustomButtonConfig): string {
  switch (c.actionType) {
    case 'tax':
      return `Adds ${c.value}% tax`;
    case 'tip':
      return `Adds a ${c.value}% tip`;
    case 'multiplier':
      return `Multiplies by ${c.value}`;
    case 'doubleZero':
      return `Types ${c.value}`;
    case 'constant':
      return `Enters ${c.value}`;
    case 'formula':
      return `Runs ${c.value.replace(/\*/g, '×').replace(/\//g, '÷')}`;
    default:
      return UNARY_NAMES[c.value] ?? 'Original function';
  }
}
