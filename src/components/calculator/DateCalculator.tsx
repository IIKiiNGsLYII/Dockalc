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

export function DateCalculator({ onLogHistory, playClick, dateFormat }: Props) {
  const today = todayIso();
  const [from, setFrom] = useState(today);
  const [to, setTo] = useState(addDays(today, 365));
  const [inclusive, setInclusive] = useState(false);
  const [offset, setOffset] = useState('30');
  const [unit, setUnit] = useState<'days' | 'months'>('days');

  const valid = (iso: string) => /^\d{4}-\d{2}-\d{2}$/.test(iso);
  const ok = valid(from) && valid(to);
  const diff = ok ? dateDifference(from, to, inclusive) : null;
  const doyFrom = valid(from) ? dayOfYear(from) : null;
  const doyTo = valid(to) ? dayOfYear(to) : null;
  const shifted = valid(from) ? (unit === 'days' ? addDays(from, Math.trunc(num(offset))) : addMonths(from, Math.trunc(num(offset)))) : '';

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
        Count the end day too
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

      <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground pt-1">Add or subtract from the start date</div>
      <div className="grid grid-cols-[1fr_auto] gap-2 items-end">
        <Field label="Amount (use − to go back)" value={offset} onChange={setOffset} step="1" />
        <div className="flex gap-1 p-1 rounded-lg border border-border bg-inset">
          {(['days', 'months'] as const).map((u) => (
            <button
              key={u}
              type="button"
              onClick={() => setUnit(u)}
              className={`px-2.5 py-0.5 rounded-md text-[11px] font-semibold capitalize cursor-pointer ${
                unit === u ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {u}
            </button>
          ))}
        </div>
      </div>
      {shifted && (
        <ResultCard>
          <ResultRow label={`${fmtDate(from)} ${num(offset) < 0 ? '−' : '+'} ${plural(Math.abs(Math.trunc(num(offset))), unit.slice(0, -1))}`} value={fmtDate(shifted)} strong />
          <ResultRow label="Day of year" value={`Day ${dayOfYear(shifted).day}`} />
        </ResultCard>
      )}
    </div>
  );
}
