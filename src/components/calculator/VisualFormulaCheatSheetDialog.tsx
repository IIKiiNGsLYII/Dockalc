import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import {
  BookOpen,
  Search,
  ArrowRight,
  Copy,
  Check,
  PlusCircle,
  Hash,
  Activity,
  Layers,
  Percent,
} from 'lucide-react';
import { toast } from 'sonner';
import { THEMES } from '@/lib/themes';
import type { CalculatorTheme } from '@/types/calculator';

export type FormulaCategory = 'geometry' | 'algebra' | 'finance' | 'physics' | 'engineering' | 'insurance' | 'everyday';

// Builds a formula card from a plain function of its inputs (in input order).
const simple = (
  id: string,
  name: string,
  category: FormulaCategory,
  formulaLaTeX: string,
  description: string,
  inputs: VisualFormulaItem['inputs'],
  fn: (v: number[]) => number,
  expr: (v: number[]) => string,
  fmt: (r: number) => string,
): VisualFormulaItem => ({
  id,
  name,
  category,
  formulaLaTeX,
  description,
  inputs,
  calculate: (vals) => {
    const v = inputs.map((i) => vals[i.key] ?? i.defaultValue);
    const result = fn(v);
    return { result, expression: expr(v), formattedResult: Number.isFinite(result) ? fmt(result) : 'Undefined' };
  },
});
const n2 = (r: number) => r.toLocaleString(undefined, { maximumFractionDigits: 2 });
const usd = (r: number) => `$${r.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const pct = (r: number) => `${r.toFixed(2)}%`;

export interface VisualFormulaItem {
  id: string;
  name: string;
  category: FormulaCategory;
  formulaLaTeX: string;
  description: string;
  inputs: {
    key: string;
    label: string;
    defaultValue: number;
    unit?: string;
  }[];
  calculate: (values: Record<string, number>) => {
    result: number;
    expression: string;
    formattedResult: string;
  };
}

export const FORMULA_LIBRARY: VisualFormulaItem[] = [
  // GEOMETRY
  {
    id: 'circle-area',
    name: 'Area of a Circle',
    category: 'geometry',
    formulaLaTeX: 'A = π · r²',
    description: 'Calculate the total interior surface area of a circle given its radius.',
    inputs: [{ key: 'r', label: 'Radius (r)', defaultValue: 5, unit: 'm' }],
    calculate: (v) => {
      const r = v.r ?? 5;
      const res = Math.PI * r * r;
      return {
        result: res,
        expression: `3.14159265 * (${r} ^ 2)`,
        formattedResult: res.toFixed(4),
      };
    },
  },
  {
    id: 'pythagoras',
    name: 'Pythagorean Theorem',
    category: 'geometry',
    formulaLaTeX: 'c = √(a² + b²)',
    description: 'Find hypotenuse (c) of a right triangle from legs (a) and (b).',
    inputs: [
      { key: 'a', label: 'Leg (a)', defaultValue: 3 },
      { key: 'b', label: 'Leg (b)', defaultValue: 4 },
    ],
    calculate: (v) => {
      const a = v.a ?? 3;
      const b = v.b ?? 4;
      const res = Math.sqrt(a * a + b * b);
      return {
        result: res,
        expression: `sqrt((${a} ^ 2) + (${b} ^ 2))`,
        formattedResult: res.toFixed(4),
      };
    },
  },
  {
    id: 'sphere-volume',
    name: 'Volume of a Sphere',
    category: 'geometry',
    formulaLaTeX: 'V = ⁴⁄₃ · π · r³',
    description: 'Compute 3D capacity volume enclosed by a spherical boundary.',
    inputs: [{ key: 'r', label: 'Radius (r)', defaultValue: 3 }],
    calculate: (v) => {
      const r = v.r ?? 3;
      const res = (4 / 3) * Math.PI * Math.pow(r, 3);
      return {
        result: res,
        expression: `(4 / 3) * 3.14159265 * (${r} ^ 3)`,
        formattedResult: res.toFixed(4),
      };
    },
  },
  {
    id: 'cylinder-volume',
    name: 'Volume of a Cylinder',
    category: 'geometry',
    formulaLaTeX: 'V = π · r² · h',
    description: 'Calculate 3D space volume of a right circular cylinder.',
    inputs: [
      { key: 'r', label: 'Radius (r)', defaultValue: 4 },
      { key: 'h', label: 'Height (h)', defaultValue: 10 },
    ],
    calculate: (v) => {
      const r = v.r ?? 4;
      const h = v.h ?? 10;
      const res = Math.PI * r * r * h;
      return {
        result: res,
        expression: `3.14159265 * (${r} ^ 2) * ${h}`,
        formattedResult: res.toFixed(4),
      };
    },
  },

  // ALGEBRA
  {
    id: 'quadratic-roots',
    name: 'Quadratic Formula (Root 1)',
    category: 'algebra',
    formulaLaTeX: 'x = (-b + √(b² - 4ac)) / (2a)',
    description: 'Solve polynomial ax² + bx + c = 0 for the positive discriminant root.',
    inputs: [
      { key: 'a', label: 'Coefficient (a)', defaultValue: 1 },
      { key: 'b', label: 'Coefficient (b)', defaultValue: -5 },
      { key: 'c', label: 'Constant (c)', defaultValue: 6 },
    ],
    calculate: (v) => {
      const a = v.a ?? 1;
      const b = v.b ?? -5;
      const c = v.c ?? 6;
      const disc = b * b - 4 * a * c;
      const res = disc >= 0 ? (-b + Math.sqrt(disc)) / (2 * a) : NaN;
      return {
        result: res,
        expression: `(-(${b}) + sqrt((${b}^2) - (4*${a}*${c}))) / (2*${a})`,
        formattedResult: isNaN(res) ? 'No real root (negative disc)' : res.toFixed(4),
      };
    },
  },
  {
    id: 'slope',
    name: 'Slope Between Two Points',
    category: 'algebra',
    formulaLaTeX: 'm = (y₂ - y₁) / (x₂ - x₁)',
    description: 'Determine the gradient steepness of a line connecting coordinates.',
    inputs: [
      { key: 'x1', label: 'Point 1 (x₁)', defaultValue: 1 },
      { key: 'y1', label: 'Point 1 (y₁)', defaultValue: 2 },
      { key: 'x2', label: 'Point 2 (x₂)', defaultValue: 5 },
      { key: 'y2', label: 'Point 2 (y₂)', defaultValue: 10 },
    ],
    calculate: (v) => {
      const dx = (v.x2 ?? 5) - (v.x1 ?? 1);
      const dy = (v.y2 ?? 10) - (v.y1 ?? 2);
      const res = dx !== 0 ? dy / dx : Infinity;
      return {
        result: res,
        expression: `(${dy}) / (${dx})`,
        formattedResult: isFinite(res) ? res.toFixed(4) : 'Undefined (vertical line)',
      };
    },
  },
  {
    id: 'distance',
    name: 'Euclidean Distance',
    category: 'algebra',
    formulaLaTeX: 'd = √((x₂ - x₁)² + (y₂ - y₁)²)',
    description: 'Compute straight-line 2D Cartesian distance between two points.',
    inputs: [
      { key: 'x1', label: 'x₁', defaultValue: 0 },
      { key: 'y1', label: 'y₁', defaultValue: 0 },
      { key: 'x2', label: 'x₂', defaultValue: 6 },
      { key: 'y2', label: 'y₂', defaultValue: 8 },
    ],
    calculate: (v) => {
      const dx = (v.x2 ?? 6) - (v.x1 ?? 0);
      const dy = (v.y2 ?? 8) - (v.y1 ?? 0);
      const res = Math.sqrt(dx * dx + dy * dy);
      return {
        result: res,
        expression: `sqrt(((${dx})^2) + ((${dy})^2))`,
        formattedResult: res.toFixed(4),
      };
    },
  },
  {
    id: 'pct-change',
    name: 'Percentage Change',
    category: 'algebra',
    formulaLaTeX: 'Δ% = ((New - Old) / Old) · 100',
    description: 'Quantify relative percentage growth or decrease between values.',
    inputs: [
      { key: 'oldVal', label: 'Initial (Old)', defaultValue: 50 },
      { key: 'newVal', label: 'Final (New)', defaultValue: 75 },
    ],
    calculate: (v) => {
      const oldV = v.oldVal ?? 50;
      const newV = v.newVal ?? 75;
      const res = oldV !== 0 ? ((newV - oldV) / Math.abs(oldV)) * 100 : 0;
      return {
        result: res,
        expression: `((${newV} - ${oldV}) / ${oldV}) * 100`,
        formattedResult: `${res >= 0 ? '+' : ''}${res.toFixed(2)}%`,
      };
    },
  },

  // FINANCE
  {
    id: 'compound-interest',
    name: 'Compound Interest (Future Value)',
    category: 'finance',
    formulaLaTeX: 'A = P · (1 + r/n)^(nt)',
    description: 'Calculate accrued wealth with interest compounding over time.',
    inputs: [
      { key: 'P', label: 'Principal (P)', defaultValue: 1000, unit: '$' },
      { key: 'r', label: 'Annual Rate (r%)', defaultValue: 7, unit: '%' },
      { key: 'n', label: 'Compounding / yr (n)', defaultValue: 12 },
      { key: 't', label: 'Years (t)', defaultValue: 5 },
    ],
    calculate: (v) => {
      const P = v.P ?? 1000;
      const r = (v.r ?? 7) / 100;
      const n = v.n ?? 12;
      const t = v.t ?? 5;
      const res = P * Math.pow(1 + r / n, n * t);
      return {
        result: res,
        expression: `${P} * ((1 + (${r} / ${n})) ^ (${n * t}))`,
        formattedResult: `$${res.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      };
    },
  },
  {
    id: 'loan-emi',
    name: 'Monthly Loan Payment (EMI)',
    category: 'finance',
    formulaLaTeX: 'M = P · [r(1+r)ⁿ] / [(1+r)ⁿ - 1]',
    description: 'Standard amortized monthly payment for personal loans and mortgages.',
    inputs: [
      { key: 'P', label: 'Loan Amount (P)', defaultValue: 250000, unit: '$' },
      { key: 'r', label: 'Annual Rate (r%)', defaultValue: 6.5, unit: '%' },
      { key: 'n', label: 'Term (Years)', defaultValue: 30 },
    ],
    calculate: (v) => {
      const P = v.P ?? 250000;
      const annualR = (v.r ?? 6.5) / 100;
      const monthlyR = annualR / 12;
      const months = (v.n ?? 30) * 12;
      let res = 0;
      if (monthlyR > 0) {
        res = (P * monthlyR * Math.pow(1 + monthlyR, months)) / (Math.pow(1 + monthlyR, months) - 1);
      } else {
        res = P / months;
      }
      return {
        result: res,
        expression: `${P} * (${monthlyR.toFixed(6)} * ((1 + ${monthlyR.toFixed(6)}) ^ ${months})) / (((1 + ${monthlyR.toFixed(6)}) ^ ${months}) - 1)`,
        formattedResult: `$${res.toFixed(2)} / month`,
      };
    },
  },
  {
    id: 'cagr',
    name: 'Compound Annual Growth Rate (CAGR)',
    category: 'finance',
    formulaLaTeX: 'CAGR = (EV / BV)^(1/n) - 1',
    description: 'Geometric progression ratio for multi-year financial returns.',
    inputs: [
      { key: 'BV', label: 'Start Value (BV)', defaultValue: 10000, unit: '$' },
      { key: 'EV', label: 'End Value (EV)', defaultValue: 25000, unit: '$' },
      { key: 'n', label: 'Years (n)', defaultValue: 5 },
    ],
    calculate: (v) => {
      const BV = v.BV ?? 10000;
      const EV = v.EV ?? 25000;
      const n = v.n ?? 5;
      const res = BV > 0 && n > 0 ? (Math.pow(EV / BV, 1 / n) - 1) * 100 : 0;
      return {
        result: res,
        expression: `((( ${EV} / ${BV} ) ^ (1 / ${n})) - 1) * 100`,
        formattedResult: `${res.toFixed(2)}% / year`,
      };
    },
  },

  // PHYSICS
  {
    id: 'kinetic-energy',
    name: 'Kinetic Energy',
    category: 'physics',
    formulaLaTeX: 'KE = ½ · m · v²',
    description: 'Mechanical energy stored in an object moving with velocity v.',
    inputs: [
      { key: 'm', label: 'Mass (m)', defaultValue: 10, unit: 'kg' },
      { key: 'v', label: 'Velocity (v)', defaultValue: 15, unit: 'm/s' },
    ],
    calculate: (v) => {
      const m = v.m ?? 10;
      const vel = v.v ?? 15;
      const res = 0.5 * m * vel * vel;
      return {
        result: res,
        expression: `0.5 * ${m} * (${vel} ^ 2)`,
        formattedResult: `${res.toLocaleString()} Joules`,
      };
    },
  },
  {
    id: 'ohms-law',
    name: "Ohm's Law (Voltage)",
    category: 'physics',
    formulaLaTeX: 'V = I · R',
    description: 'Electric potential difference proportional to current and resistance.',
    inputs: [
      { key: 'I', label: 'Current (I)', defaultValue: 2.5, unit: 'A' },
      { key: 'R', label: 'Resistance (R)', defaultValue: 8, unit: 'Ω' },
    ],
    calculate: (v) => {
      const I = v.I ?? 2.5;
      const R = v.R ?? 8;
      const res = I * R;
      return {
        result: res,
        expression: `${I} * ${R}`,
        formattedResult: `${res.toFixed(2)} Volts`,
      };
    },
  },
  {
    id: 'force-fma',
    name: "Newton's Second Law (Force)",
    category: 'physics',
    formulaLaTeX: 'F = m · a',
    description: 'Total net force required to accelerate a mass.',
    inputs: [
      { key: 'm', label: 'Mass (m)', defaultValue: 1200, unit: 'kg' },
      { key: 'a', label: 'Acceleration (a)', defaultValue: 3.5, unit: 'm/s²' },
    ],
    calculate: (v) => {
      const m = v.m ?? 1200;
      const a = v.a ?? 3.5;
      const res = m * a;
      return {
        result: res,
        expression: `${m} * ${a}`,
        formattedResult: `${res.toLocaleString()} Newtons`,
      };
    },
  },
  // ENGINEERING
  simple('stress', 'Stress', 'engineering', 'σ = F / A', 'Force spread over an area.',
    [{ key: 'F', label: 'Force (F)', defaultValue: 5000, unit: 'N' }, { key: 'A', label: 'Area (A)', defaultValue: 0.02, unit: 'm²' }],
    ([F, A]) => F / A, ([F, A]) => `${F} / ${A}`, (r) => `${n2(r)} Pa`),
  simple('fluid-pressure', 'Fluid Pressure at Depth', 'engineering', 'P = ρ · g · h', 'Pressure from a column of fluid.',
    [{ key: 'rho', label: 'Density (ρ)', defaultValue: 1000, unit: 'kg/m³' }, { key: 'h', label: 'Depth (h)', defaultValue: 10, unit: 'm' }],
    ([rho, h]) => rho * 9.81 * h, ([rho, h]) => `${rho} * 9.81 * ${h}`, (r) => `${n2(r)} Pa`),
  simple('torque', 'Torque', 'engineering', 'τ = F · r', 'Turning force at a distance from the pivot.',
    [{ key: 'F', label: 'Force (F)', defaultValue: 50, unit: 'N' }, { key: 'r', label: 'Lever arm (r)', defaultValue: 0.3, unit: 'm' }],
    ([F, r]) => F * r, ([F, r]) => `${F} * ${r}`, (r) => `${n2(r)} N·m`),
  simple('electric-power', 'Electrical Power', 'engineering', 'P = V · I', 'Power used by a circuit.',
    [{ key: 'V', label: 'Voltage (V)', defaultValue: 120, unit: 'V' }, { key: 'I', label: 'Current (I)', defaultValue: 15, unit: 'A' }],
    ([V, I]) => V * I, ([V, I]) => `${V} * ${I}`, (r) => `${n2(r)} W`),
  simple('flow-rate', 'Flow Rate', 'engineering', 'Q = A · v', 'Volume of fluid moving through a pipe.',
    [{ key: 'A', label: 'Pipe area (A)', defaultValue: 0.05, unit: 'm²' }, { key: 'v', label: 'Velocity (v)', defaultValue: 2, unit: 'm/s' }],
    ([A, v]) => A * v, ([A, v]) => `${A} * ${v}`, (r) => `${n2(r)} m³/s`),
  simple('resistors-parallel', 'Resistors in Parallel', 'engineering', 'R = (R₁ · R₂) / (R₁ + R₂)', 'Two resistors side by side. In series, just add them.',
    [{ key: 'R1', label: 'R₁', defaultValue: 100, unit: 'Ω' }, { key: 'R2', label: 'R₂', defaultValue: 220, unit: 'Ω' }],
    ([a, b]) => (a * b) / (a + b), ([a, b]) => `(${a} * ${b}) / (${a} + ${b})`, (r) => `${n2(r)} Ω`),

  // INSURANCE & BUSINESS
  simple('loss-ratio', 'Loss Ratio', 'insurance', 'Loss Ratio = Losses / Premium × 100', 'Share of premium paid out in claims.',
    [{ key: 'L', label: 'Incurred losses', defaultValue: 65000, unit: '$' }, { key: 'P', label: 'Earned premium', defaultValue: 100000, unit: '$' }],
    ([L, P]) => (L / P) * 100, ([L, P]) => `${L} / ${P} * 100`, pct),
  simple('combined-ratio', 'Combined Ratio', 'insurance', 'CR = (Losses + Expenses) / Premium × 100', 'Under 100% means an underwriting profit.',
    [{ key: 'L', label: 'Incurred losses', defaultValue: 65000, unit: '$' }, { key: 'E', label: 'Expenses', defaultValue: 28000, unit: '$' }, { key: 'P', label: 'Earned premium', defaultValue: 100000, unit: '$' }],
    ([L, E, P]) => ((L + E) / P) * 100, ([L, E, P]) => `(${L} + ${E}) / ${P} * 100`, pct),
  simple('rate-per-100', 'Premium from Rate per $100', 'insurance', 'Premium = Coverage / 100 × Rate', 'Premium when the rate is per $100 of coverage.',
    [{ key: 'C', label: 'Coverage amount', defaultValue: 250000, unit: '$' }, { key: 'R', label: 'Rate per $100', defaultValue: 0.45, unit: '$' }],
    ([C, R]) => (C / 100) * R, ([C, R]) => `${C} / 100 * ${R}`, usd),
  simple('profit-margin', 'Profit Margin', 'insurance', 'Margin = (Price − Cost) / Price × 100', 'Profit as a share of the price.',
    [{ key: 'P', label: 'Price', defaultValue: 150, unit: '$' }, { key: 'C', label: 'Cost', defaultValue: 90, unit: '$' }],
    ([P, C]) => ((P - C) / P) * 100, ([P, C]) => `(${P} - ${C}) / ${P} * 100`, pct),
  simple('markup', 'Markup', 'insurance', 'Markup = (Price − Cost) / Cost × 100', 'Profit as a share of the cost.',
    [{ key: 'P', label: 'Price', defaultValue: 150, unit: '$' }, { key: 'C', label: 'Cost', defaultValue: 90, unit: '$' }],
    ([P, C]) => ((P - C) / C) * 100, ([P, C]) => `(${P} - ${C}) / ${C} * 100`, pct),
  simple('break-even', 'Break-Even Units', 'insurance', 'Units = Fixed Costs / (Price − Variable Cost)', 'Sales needed to cover fixed costs.',
    [{ key: 'F', label: 'Fixed costs', defaultValue: 12000, unit: '$' }, { key: 'P', label: 'Price per unit', defaultValue: 50, unit: '$' }, { key: 'V', label: 'Variable cost per unit', defaultValue: 20, unit: '$' }],
    ([F, P, V]) => F / (P - V), ([F, P, V]) => `${F} / (${P} - ${V})`, (r) => `${n2(Math.ceil(r))} units`),

  simple('pro-rata-refund', 'Pro-Rata Return Premium', 'insurance', 'Refund = Premium × Unused Days / Term Days', 'Unearned premium when a policy cancels mid-term.',
    [{ key: 'P', label: 'Term premium', defaultValue: 1200, unit: '$' }, { key: 'U', label: 'Unused days', defaultValue: 184 }, { key: 'T', label: 'Term days', defaultValue: 365 }],
    ([P, U, T]) => (P * U) / T, ([P, U, T]) => `${P} * ${U} / ${T}`, usd),
  simple('short-rate-refund', 'Short-Rate Return Premium', 'insurance', 'Refund = Pro-Rata Refund × (1 − Penalty% / 100)', 'Pro-rata refund minus a short-rate penalty. Set the penalty to 0 for pro-rata.',
    [{ key: 'P', label: 'Term premium', defaultValue: 1200, unit: '$' }, { key: 'U', label: 'Unused days', defaultValue: 184 }, { key: 'T', label: 'Term days', defaultValue: 365 }, { key: 'S', label: 'Penalty', defaultValue: 10, unit: '%' }],
    ([P, U, T, S]) => ((P * U) / T) * (1 - S / 100), ([P, U, T, S]) => `${P} * ${U} / ${T} * (1 - ${S} / 100)`, usd),
  simple('mid-term-change', 'Mid-Term Change Premium', 'insurance', 'Change = (New − Old Premium) × Days Left / Term Days', 'Additional (or return, if negative) premium for an endorsement.',
    [{ key: 'N', label: 'New annual premium', defaultValue: 1450, unit: '$' }, { key: 'O', label: 'Old annual premium', defaultValue: 1200, unit: '$' }, { key: 'D', label: 'Days left', defaultValue: 245 }, { key: 'T', label: 'Term days', defaultValue: 365 }],
    ([N, O, D, T]) => ((N - O) * D) / T, ([N, O, D, T]) => `(${N} - ${O}) * ${D} / ${T}`, usd),
  simple('commission', 'Commission Split', 'insurance', 'Producer = Premium × Comm% × Share%', "Producer's share of the agency commission.",
    [{ key: 'P', label: 'Premium', defaultValue: 2500, unit: '$' }, { key: 'C', label: 'Commission', defaultValue: 15, unit: '%' }, { key: 'S', label: 'Producer share', defaultValue: 40, unit: '%' }],
    ([P, C, S]) => (P * C * S) / 10000, ([P, C, S]) => `${P} * ${C} / 100 * ${S} / 100`, usd),
  simple('monthly-installment', 'Monthly Installment', 'insurance', 'Monthly = Annual / 12 + Fee', 'Annual premium split into 12 payments.',
    [{ key: 'A', label: 'Annual premium', defaultValue: 1200, unit: '$' }, { key: 'F', label: 'Installment fee', defaultValue: 5, unit: '$' }],
    ([A, F]) => A / 12 + F, ([A, F]) => `${A} / 12 + ${F}`, usd),

  // EVERYDAY
  simple('tip', 'Tip & Total', 'everyday', 'Total = Bill × (1 + Tip% / 100)', 'Bill including the tip.',
    [{ key: 'B', label: 'Bill', defaultValue: 64.5, unit: '$' }, { key: 'T', label: 'Tip', defaultValue: 20, unit: '%' }],
    ([B, T]) => B * (1 + T / 100), ([B, T]) => `${B} * (1 + ${T} / 100)`, usd),
  simple('sales-tax', 'Price with Sales Tax', 'everyday', 'Total = Price × (1 + Tax% / 100)', 'Price after sales tax.',
    [{ key: 'P', label: 'Price', defaultValue: 249.99, unit: '$' }, { key: 'T', label: 'Tax rate', defaultValue: 7, unit: '%' }],
    ([P, T]) => P * (1 + T / 100), ([P, T]) => `${P} * (1 + ${T} / 100)`, usd),
  simple('unit-price', 'Unit Price', 'everyday', 'Unit Price = Price / Quantity', 'Compare deals by price per item.',
    [{ key: 'P', label: 'Price', defaultValue: 18.99, unit: '$' }, { key: 'Q', label: 'Quantity', defaultValue: 24 }],
    ([P, Q]) => P / Q, ([P, Q]) => `${P} / ${Q}`, usd),
  simple('mpg', 'Miles per Gallon', 'everyday', 'MPG = Miles / Gallons', 'Fuel economy for a trip or tank.',
    [{ key: 'M', label: 'Miles driven', defaultValue: 342, unit: 'mi' }, { key: 'G', label: 'Gallons used', defaultValue: 12.4, unit: 'gal' }],
    ([M, G]) => M / G, ([M, G]) => `${M} / ${G}`, (r) => `${n2(r)} MPG`),
];

interface VisualFormulaCheatSheetDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onInsertExpression?: (expr: string) => void;
  onInsertResult?: (result: string) => void;
  theme?: CalculatorTheme;
  customThemeStyle?: React.CSSProperties;
}

export const VisualFormulaCheatSheetDialog: React.FC<VisualFormulaCheatSheetDialogProps> = ({
  open,
  onOpenChange,
  onInsertExpression,
  onInsertResult,
  theme,
  customThemeStyle,
}) => {

  // Colors come from the active theme's shared tokens (see index.css), so every theme matches.
  const themeClasses = {
    dialog: 'bg-popover text-popover-foreground border-border shadow-2xl',
    header: 'border-border/40',
    search: 'bg-card text-foreground border-border placeholder:text-muted-foreground',
    card: 'bg-card border-border text-card-foreground shadow-xs',
    formulaBox: 'bg-inset border-border text-primary',
    input: 'bg-inset border-border text-foreground',
    badge: 'bg-primary/10 text-primary border-primary/20',
    accentText: 'text-primary',
    categoryActive: 'bg-primary text-primary-foreground font-bold shadow-xs',
    categoryInactive: 'bg-secondary text-muted-foreground hover:text-foreground hover:bg-accent',
    buttonPrimary: 'bg-primary hover:bg-primary/90 text-primary-foreground shadow-xs',
    buttonSecondary: 'bg-secondary text-foreground border-border hover:bg-accent',
    mutedText: 'text-muted-foreground',
    headingText: 'text-foreground',
  };
  const [selectedCategory, setSelectedCategory] = useState<'all' | FormulaCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [inputValues, setInputValues] = useState<Record<string, Record<string, number>>>(() => {
    const initial: Record<string, Record<string, number>> = {};
    FORMULA_LIBRARY.forEach((item) => {
      initial[item.id] = {};
      item.inputs.forEach((inp) => {
        initial[item.id][inp.key] = inp.defaultValue;
      });
    });
    return initial;
  });

  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleInputChange = (formulaId: string, inputKey: string, val: string) => {
    const num = parseFloat(val);
    setInputValues((prev) => ({
      ...prev,
      [formulaId]: {
        ...(prev[formulaId] || {}),
        [inputKey]: isNaN(num) ? 0 : num,
      },
    }));
  };

  const filteredFormulas = FORMULA_LIBRARY.filter((item) => {
    const matchesCategory = selectedCategory === 'all' || item.category === selectedCategory;
    const matchesSearch =
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.formulaLaTeX.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const handleCopyResult = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    toast.success('Copied formula result to clipboard');
    setTimeout(() => setCopiedId(null), 1500);
  };

  const handleInsertExpr = (expr: string, name: string) => {
    if (onInsertExpression) {
      onInsertExpression(expr);
      toast.success(`Inserted formula expression for "${name}" into calculator`);
      onOpenChange(false);
    }
  };

  const handleInsertRes = (val: number, name: string) => {
    if (onInsertResult) {
      onInsertResult(String(val));
      toast.success(`Inserted result (${val}) for "${name}" into calculator`);
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={`max-w-[calc(100%-2rem)] md:max-w-3xl max-h-[88vh] overflow-y-auto p-4 sm:p-6 w-full ${themeClasses.dialog}`}
        style={customThemeStyle}
      >
        <DialogHeader className={`pb-3 border-b ${themeClasses.header}`}>
          <div className="flex items-center gap-2">
            <BookOpen className={`w-5 h-5 ${themeClasses.accentText}`} />
            <DialogTitle className={`text-lg md:text-xl font-bold ${themeClasses.headingText}`}>
              Visual Formula Cheat Sheet
            </DialogTitle>
          </div>
          <DialogDescription className={`text-xs ${themeClasses.mutedText}`}>
            Fill in a formula, then send the math or the answer to the calculator.
          </DialogDescription>
        </DialogHeader>

        {/* Controls: Search and Category Pills */}
        <div className="space-y-3 pt-2">
          <div className="relative">
            <Search className={`w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 ${themeClasses.mutedText}`} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search formulas (e.g. circle, loss ratio, tip)..."
              className={`w-full pl-9 pr-3 py-2 text-xs rounded-lg border focus:outline-none focus:ring-1 focus:ring-current ${themeClasses.search}`}
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5 pb-1 text-xs">
            {[
              { id: 'all', label: 'All Formulas' },
              { id: 'geometry', label: 'Geometry' },
              { id: 'algebra', label: 'Algebra' },
              { id: 'finance', label: 'Finance' },
              { id: 'physics', label: 'Physics' },
              { id: 'engineering', label: 'Engineering' },
              { id: 'insurance', label: 'Insurance & Business' },
              { id: 'everyday', label: 'Everyday' },
            ].map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id as any)}
                className={`px-3 py-1 rounded-lg text-xs font-medium cursor-pointer transition-all whitespace-nowrap ${
                  selectedCategory === cat.id
                    ? themeClasses.categoryActive
                    : themeClasses.categoryInactive
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* Formula Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 pt-2">
          {filteredFormulas.map((f) => {
            const vals = inputValues[f.id] || {};
            const calc = f.calculate(vals);

            return (
              <div
                key={f.id}
                className={`p-3.5 rounded-xl border flex flex-col justify-between space-y-3 shadow-xs transition-all ${themeClasses.card}`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className={`text-xs font-bold ${themeClasses.headingText}`}>{f.name}</h4>
                      <p className={`text-[11px] leading-snug line-clamp-2 ${themeClasses.mutedText}`}>
                        {f.description}
                      </p>
                    </div>
                    <span className={`text-[9px] uppercase tracking-wider px-2 py-0.5 rounded-md font-mono border shrink-0 ${themeClasses.badge}`}>
                      {f.category}
                    </span>
                  </div>

                  {/* Formula LaTeX / Mathematical Display */}
                  <div className={`px-2.5 py-1.5 rounded-lg border font-mono text-xs font-bold flex items-center justify-between ${themeClasses.formulaBox}`}>
                    <span>{f.formulaLaTeX}</span>
                  </div>
                </div>

                {/* Input Fields */}
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {f.inputs.map((inp) => (
                    <div key={inp.key} className="space-y-0.5">
                      <label className={`text-[10px] font-medium flex items-center justify-between ${themeClasses.mutedText}`}>
                        <span>{inp.label}</span>
                        {inp.unit && <span className="text-[9px] opacity-70">({inp.unit})</span>}
                      </label>
                      <input
                        type="number"
                        step="any"
                        value={vals[inp.key] !== undefined ? vals[inp.key] : inp.defaultValue}
                        onChange={(e) => handleInputChange(f.id, inp.key, e.target.value)}
                        className={`w-full px-2 py-1 text-xs rounded border font-mono focus:outline-none focus:ring-1 focus:ring-current ${themeClasses.input}`}
                      />
                    </div>
                  ))}
                </div>

                {/* Live Computed Result */}
                <div className={`pt-1 border-t space-y-2 ${themeClasses.header}`}>
                  <div className="flex items-center justify-between text-xs">
                    <span className={`text-[11px] font-medium ${themeClasses.mutedText}`}>Result:</span>
                    <span className={`font-mono font-bold text-xs ${themeClasses.accentText}`}>
                      {calc.formattedResult}
                    </span>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex items-center gap-1.5 pt-0.5">
                    <button
                      type="button"
                      onClick={() => handleCopyResult(f.id, String(calc.result))}
                      className={`p-1.5 rounded-md border text-xs transition-colors cursor-pointer ${themeClasses.buttonSecondary}`}
                      title="Copy result"
                    >
                      {copiedId === f.id ? (
                        <Check className="w-3.5 h-3.5 text-emerald-500" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                    {onInsertExpression && (
                      <button
                        type="button"
                        onClick={() => handleInsertExpr(calc.expression, f.name)}
                        className={`flex-1 py-1 px-2 rounded-md border text-[11px] font-semibold transition-colors flex items-center justify-center gap-1 cursor-pointer ${themeClasses.buttonSecondary}`}
                      >
                        <Layers className={`w-3 h-3 ${themeClasses.accentText}`} />
                        <span>Insert Formula</span>
                      </button>
                    )}
                    {onInsertResult && (
                      <button
                        type="button"
                        onClick={() => handleInsertRes(calc.result, f.name)}
                        className={`flex-1 py-1 px-2 rounded-md text-[11px] font-semibold transition-colors flex items-center justify-center gap-1 cursor-pointer shadow-xs ${themeClasses.buttonPrimary}`}
                      >
                        <PlusCircle className="w-3 h-3" />
                        <span>Insert Result</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </DialogContent>
    </Dialog>
  );
};
