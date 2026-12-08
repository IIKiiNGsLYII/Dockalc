import { useState } from 'react';
import { CalendarDays } from 'lucide-react';
import { type DateFormat, addDays, addMonths, dateDifference, dayOfYear, todayIso } from '@/lib/dateMath';
import { Field, ResultCard, ResultRow, SaveButton, fmtDate, num } from './financeParts';

interface Props {
  onLogHistory: (expression: string, result: string, note?: string) => void;
  playClick?: (type?: 'num' | 'op' | 'fn' | 'equal' | 'clear') => void;
  dateFormat?: DateFormat;
}

const plural = (n: number, w: string) => `${n} ${w}${Math.abs(n) === 1 ? '' : 's'}`;

type Unit = 'days' | 'weeks' | 'months' | 'years';
const UNITS: Unit[] = ['days', 'weeks', 'months', 'years'];
// Common policy terms and notice periods
const QUICK: { n: number; unit: Unit; label: string }[] = [
  { n: 10, unit: 'days', label: '10 days' },
  { n: 30, unit: 'days', label: '30 days' },
  { n: 60, unit: 'days', label: '60 days' },
  { n: 90, unit: 'days', label: '90 days' },
  { n: 6, unit: 'months', label: '6 months' },
  { n: 1, unit: 'years', label: '1 year' },
];

function shiftDate(iso: string, n: number, unit: Unit) {
  if (unit === 'days') return addDays(iso, n);
  if (unit === 'weeks') return addDays(iso, n * 7);
  return addMonths(iso, unit === 'years' ? n * 12 : n);
}

const seg = (on: boolean) =>
  `px-2.5 py-1 rounded-md text-[11px] font-semibold capitalize cursor-pointer transition-colors ${
    on ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
  }`;

export function DateCalculator({ onLogHistory, playClick, dateFormat }: Props) {
  const today = todayIso();
  const [from, setFrom] = useState(today);
  const [to, setTo] = useState(addDays(today, 365));
  const [inclusive, setInclusive] = useState(false);
  const [base, setBase] = useState(today);
  const [dir, setDir] = useState<1 | -1>(1);
  const [offset, setOffset] = useState('30');
  const [unit, setUnit] = useState<Unit>('days');

  const valid = (iso: string) => /^\d{4}-\d{2}-\d{2}$/.test(iso);
  const ok = valid(from) && valid(to);
  const diff = ok ? dateDifference(from, to, inclusive) : null;
  const doyFrom = valid(from) ? dayOfYear(from) : null;
  const doyTo = valid(to) ? dayOfYear(to) : null;
  const amount = Math.abs(Math.trunc(num(offset)));
  const shifted = valid(base) ? shiftDate(base, dir * amount, unit) : '';
  const shiftLabel = `${fmtDate(base)} ${dir < 0 ? '−' : '+'} ${plural(amount, unit.slice(0, -1))}`;

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-border/40">
        <div className="flex items-center gap-1.5 min-w-0">
          <CalendarDays className="w-4 h-4 text-primary shrink-0" />
          <span className="font-bold text-xs sm:text-sm">Date Calculator</span>
        </div>
        {diff && (
          <SaveButton
            onClick={() => {
              playClick?.('equal');
              onLogHistory(`${fmtDate(from)} → ${fmtDate(to)}${inclusive ? ' (incl. end day)' : ''}`, plural(diff.days, 'day'), 'Date difference');
            }}
          />
        )}
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Field label="Start date" type="date" value={from} onChange={setFrom} dateFormat={dateFormat} />
        <Field label="End date" type="date" value={to} onChange={setTo} dateFormat={dateFormat} />
      </div>
      <label className="flex items-center gap-2 text-[11px] font-semibold text-muted-foreground cursor-pointer select-none">
        <input type="checkbox" checked={inclusive} onChange={(e) => setInclusive(e.target.checked)} className="accent-primary" />
        Count end date
      </label>

      {diff && (
        <ResultCard>
          <ResultRow label="Total days" value={plural(diff.days, 'day')} strong />
          <ResultRow label="Weeks" value={`${plural(diff.weeks, 'week')}, ${plural(diff.weekDays, 'day')}`} />
          <ResultRow
            label="Years, months, days"
            value={`${diff.sign < 0 ? '− ' : ''}${plural(diff.years, 'yr')}, ${plural(diff.months, 'mo')}, ${plural(diff.remDays, 'day')}`}
          />
          {doyFrom && <ResultRow label="Start date: day of year" value={`Day ${doyFrom.day} of ${doyFrom.total} (${doyFrom.daysLeft} left)`} />}
          {doyTo && <ResultRow label="End date: day of year" value={`Day ${doyTo.day} of ${doyTo.total} (${doyTo.daysLeft} left)`} />}
        </ResultCard>
      )}

      {/* Add or subtract: pick a date, + or −, an amount and a unit */}
      <div className="rounded-lg sm:rounded-xl border border-border/70 bg-card/80 shadow-xs p-2.5 flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Add or subtract time</span>
          {shifted && (
            <button
              type="button"
              onClick={() => {
                playClick?.('equal');
                onLogHistory(shiftLabel, fmtDate(shifted), 'Date add/subtract');
              }}
              className="text-[11px] font-medium text-primary hover:underline cursor-pointer"
            >
              Save to History
            </button>
          )}
        </div>
        <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 items-end">
          <Field label="From" type="date" value={base} onChange={setBase} dateFormat={dateFormat} />
          <div className="flex gap-1 p-1 rounded-lg border border-border bg-inset">
            <button type="button" onClick={() => setDir(1)} className={seg(dir === 1)}>
              + Add
            </button>
            <button type="button" onClick={() => setDir(-1)} className={seg(dir === -1)}>
              − Subtract
            </button>
          </div>
        </div>
        <div className="grid grid-cols-[5rem_minmax(0,1fr)] gap-2 items-end">
          <Field label="Amount" value={offset} onChange={setOffset} step="1" />
          <div className="flex gap-1 p-1 rounded-lg border border-border bg-inset min-w-0">
            {UNITS.map((u) => (
              <button key={u} type="button" onClick={() => setUnit(u)} className={`${seg(unit === u)} flex-1 px-1`}>
                {u}
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap gap-1">
          {QUICK.map((q) => (
            <button
              key={q.label}
              type="button"
              onClick={() => {
                setOffset(String(q.n));
                setUnit(q.unit);
              }}
              className={`px-2 py-0.5 rounded-md border text-[11px] font-semibold cursor-pointer transition-colors ${
                amount === q.n && unit === q.unit
                  ? 'border-primary/60 bg-primary/10 text-primary'
                  : 'border-border/60 text-muted-foreground hover:text-foreground hover:bg-muted'
              }`}
            >
              {q.label}
            </button>
          ))}
        </div>
        {shifted && (
          <div className="flex items-end justify-between gap-3 pt-2 border-t border-border/40">
            <div className="min-w-0">
              <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground truncate">{shiftLabel}</div>
              <div className="text-[11px] text-muted-foreground font-mono">
                Day {dayOfYear(shifted).day} of {dayOfYear(shifted).total}
              </div>
            </div>
            <div className="font-mono font-bold text-primary text-base sm:text-lg text-right">{fmtDate(shifted)}</div>
          </div>
        )}
      </div>
    </div>
  );
}
