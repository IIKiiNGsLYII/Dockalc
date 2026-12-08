import { describe, expect, it } from 'vitest';
import { cancellationRefund, commissionSplit, midTermChange, payPlans } from '@/lib/insuranceMath';
import { addDays, addMonths, dateDifference, dayOfYear } from '@/lib/dateMath';

describe('insurance math', () => {
  it('pro-rata refund on a 365-day policy cancelled halfway-ish', () => {
    const r = cancellationRefund(1200, '2026-01-01', '2027-01-01', '2026-07-01');
    expect(r.termDays).toBe(365);
    expect(r.daysUsed).toBe(181);
    expect(r.daysRemaining).toBe(184);
    expect(r.refund).toBe(604.93); // 1200 × 184 / 365
    expect(r.earnedPremium).toBe(595.07);
  });
  it('short-rate penalty is a percent of the pro-rata refund', () => {
    const r = cancellationRefund(1200, '2026-01-01', '2027-01-01', '2026-07-01', 10);
    expect(r.penaltyAmount).toBe(60.49);
    expect(r.refund).toBe(544.44);
  });
  it('clamps cancel dates outside the term', () => {
    expect(cancellationRefund(1000, '2026-01-01', '2027-01-01', '2025-12-01').refund).toBe(1000);
    expect(cancellationRefund(1000, '2026-01-01', '2027-01-01', '2027-03-01').refund).toBe(0);
  });
  it('mid-term change, commission and pay plans', () => {
    expect(midTermChange(1000, 1365, '2026-01-01', '2027-01-01', '2026-12-02').adjustment).toBe(30);
    expect(commissionSplit(2500, 15, 40)).toEqual({ commission: 375, producer: 150, agency: 225 });
    expect(payPlans(1200, 5)).toMatchObject({ monthly: 105, quarterly: 305, totalMonthlyCost: 1260 });
  });
});

describe('date math', () => {
  it('day of year handles leap years', () => {
    expect(dayOfYear('2026-12-02')).toMatchObject({ day: 336, daysLeft: 29, total: 365 });
    expect(dayOfYear('2028-12-31')).toMatchObject({ day: 366, daysLeft: 0, leap: true });
  });
  it('differences in days and y/m/d', () => {
    expect(dateDifference('2026-01-31', '2026-03-01')).toMatchObject({ days: 29, years: 0, months: 1, remDays: 1 });
    expect(dateDifference('2024-02-29', '2026-12-02')).toMatchObject({ years: 2, months: 9, remDays: 3 });
    expect(dateDifference('2026-12-02', '2026-01-01').days).toBe(-335);
    expect(dateDifference('2026-01-01', '2026-01-01', true).days).toBe(1);
  });
  it('adds days and months', () => {
    expect(addDays('2026-12-02', 30)).toBe('2027-01-01');
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28');
  });
});

import { filterHistory, historyCsv, runningSum } from '@/lib/historyExport';
import { capResultCounts } from '@/lib/userStats';
import type { HistoryItem } from '@/types/calculator';

describe('history export and stats cap', () => {
  const h = (id: string, expression: string, result: string, note?: string) =>
    ({ id, expression, result, note, timestamp: Date.UTC(2026, 11, 1, 15), mode: 'standard' }) as HistoryItem;
  const items = [h('2', '5 × 2', '10', 'fee'), h('1', '1,000 + 200', '1,200')];
  it('searches equations, results and notes', () => {
    expect(filterHistory(items, 'fee').map((x) => x.id)).toEqual(['2']);
    expect(filterHistory(items, '1,200').map((x) => x.id)).toEqual(['1']);
    expect(filterHistory(items, '  ')).toHaveLength(2);
  });
  it('csv is oldest first with plain numbers, sum ignores commas', () => {
    const lines = historyCsv(items).split('\n');
    expect(lines[0]).toContain('"Date","Time","Equation","Result","Note","Mode"');
    expect(lines[1]).toContain('"1200"');
    expect(runningSum(items)).toBe(1210);
  });
  it('caps stored result counts at the 500 most frequent', () => {
    const counts = Object.fromEntries(Array.from({ length: 600 }, (_, i) => [String(i), i]));
    const capped = capResultCounts(counts);
    expect(Object.keys(capped)).toHaveLength(500);
    expect(capped['599']).toBe(599);
    expect(capped['0']).toBeUndefined();
  });
});

import { formatDateInput, parseDateInput } from '@/lib/dateMath';

describe('date input format', () => {
  it('formats and parses both orders', () => {
    expect(formatDateInput('2026-03-15')).toBe('03/15/2026');
    expect(formatDateInput('2026-03-15', 'dmy')).toBe('15/03/2026');
    expect(parseDateInput('3/15/2026')).toBe('2026-03-15');
    expect(parseDateInput('15/3/26', 'dmy')).toBe('2026-03-15');
    expect(parseDateInput('03152026')).toBe('2026-03-15');
    expect(parseDateInput('2-29-2028')).toBe('2028-02-29');
  });
  it('rejects impossible dates', () => {
    expect(parseDateInput('2/29/2027')).toBeNull();
    expect(parseDateInput('13/01/2026')).toBeNull();
    expect(parseDateInput('12/2026')).toBeNull();
  });
});

import { describeKey, evalFormula } from '@/lib/customFormula';

describe('key formulas', () => {
  it('evaluates friendly syntax', () => {
    expect(evalFormula('x * 245 / 365', 1200)).toBeCloseTo(805.479, 2);
    expect(evalFormula('x × 15%', 1000)).toBe(150);
    expect(evalFormula('2x + 1', 5)).toBe(11);
    expect(evalFormula('√x', 81)).toBe(9);
    expect(evalFormula('(x − 32) ÷ 9 × 5', 212)).toBe(100);
    expect(evalFormula('x^2', 3)).toBe(9);
  });
  it('rejects unsafe or broken formulas', () => {
    expect(() => evalFormula('alert(1)', 1)).toThrow();
    expect(() => evalFormula('x * (2', 1)).toThrow();
    expect(() => evalFormula('', 1)).toThrow();
  });
  it('describes keys in plain words', () => {
    expect(describeKey({ label: 'Tax', actionType: 'tax', value: '8' })).toBe('Adds 8% tax');
    expect(describeKey({ label: 'x²', actionType: 'default_unary', value: 'sqr' })).toBe('Square (x²)');
  });
});
