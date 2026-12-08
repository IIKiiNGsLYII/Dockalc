import type React from 'react';
import { useId } from 'react';
import { PlusCircle } from 'lucide-react';
import type { DateFormat } from '@/lib/dateMath';
import { DateField } from './DateField';

// Small building blocks shared by the Insurance and Dates tools in Finance mode.

export const fmtUsd = (n: number) =>
  n.toLocaleString(undefined, { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const fmtDate = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
};

const inputClass =
  'w-full py-1.5 px-2.5 text-xs font-mono font-semibold rounded-lg border outline-none transition-all bg-muted/40 text-foreground border-border/60 focus:border-primary';

export function Field({
  label,
  value,
  onChange,
  type = 'number',
  step,
  hint,
  dateFormat,
}: {
  label: string;
  value: string | number;
  onChange: (v: string) => void;
  type?: 'number' | 'date';
  step?: string;
  hint?: string;
  dateFormat?: DateFormat;
}) {
  const id = useId();
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="block text-[10px] sm:text-[11px] font-semibold text-muted-foreground mb-1 truncate" title={hint}>
        {label}
      </label>
      {type === 'date' ? (
        <DateField id={id} label={label} value={String(value)} onChange={onChange} format={dateFormat} className={inputClass} />
      ) : (
        <input id={id} type={type} step={step} value={value} onChange={(e) => onChange(e.target.value)} className={inputClass} />
      )}
    </div>
  );
}

export function ResultRow({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3 py-1.5 border-b border-border/40 last:border-0">
      <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{label}</span>
      <span className={`font-mono font-bold text-right ${strong ? 'text-primary text-sm sm:text-base' : 'text-foreground text-xs'}`}>{value}</span>
    </div>
  );
}

export function ResultCard({ children }: { children: React.ReactNode }) {
  return <div className="rounded-lg sm:rounded-xl border border-border/70 bg-card/80 shadow-xs px-2.5 py-1">{children}</div>;
}

export function SaveButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium rounded-md border border-primary/40 bg-primary/10 text-primary hover:bg-primary/20 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
      title="Add this result to History"
    >
      <PlusCircle className="w-3 h-3" />
      <span>Save to History</span>
    </button>
  );
}

export function SubTabs<T extends string>({
  tabs,
  active,
  onChange,
}: {
  tabs: { id: T; label: string }[];
  active: T;
  onChange: (id: T) => void;
}) {
  return (
    <div className="flex flex-wrap gap-1 p-1 rounded-lg border border-border bg-inset">
      {tabs.map((t) => (
        <button
          key={t.id}
          type="button"
          onClick={() => onChange(t.id)}
          className={`px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer transition-colors ${
            active === t.id ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

/** Parses an input value, treating blanks and junk as 0. */
export const num = (v: string) => {
  const n = parseFloat(v);
  return Number.isFinite(n) ? n : 0;
};
