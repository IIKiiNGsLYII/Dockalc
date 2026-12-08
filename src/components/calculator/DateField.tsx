import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { type DateFormat, formatDateInput, parseDateInput, todayIso } from '@/lib/dateMath';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const YEARS_PER_PAGE = 16;
const POP_W = 232;

interface Props {
  id?: string;
  label: string;
  value: string; // ISO yyyy-mm-dd
  onChange: (iso: string) => void;
  format?: DateFormat;
  className: string;
}

/** Text date box (one click selects it all) with our own calendar that opens under the icon. */
export function DateField({ id, label, value, onChange, format = 'mdy', className }: Props) {
  const [text, setText] = useState(() => formatDateInput(value, format));
  const [open, setOpen] = useState(false);
  const wasFocused = useRef(false);
  const iconRef = useRef<HTMLButtonElement>(null);

  // Keep the box in sync when the value or format changes from outside (but not mid-typing).
  useEffect(() => {
    if (document.activeElement?.id !== id || !id) setText(formatDateInput(value, format));
  }, [value, format, id]);

  const commit = () => {
    const iso = parseDateInput(text, format);
    if (iso) onChange(iso);
    setText(formatDateInput(iso ?? value, format));
  };

  return (
    <div className="relative">
      <input
        id={id}
        aria-label={label}
        value={text}
        placeholder={format === 'dmy' ? 'DD/MM/YYYY' : 'MM/DD/YYYY'}
        inputMode="numeric"
        onMouseDown={(e) => {
          wasFocused.current = document.activeElement === e.currentTarget;
        }}
        onClick={(e) => {
          if (!wasFocused.current) e.currentTarget.select();
        }}
        onFocus={(e) => e.currentTarget.select()}
        onChange={(e) => {
          setText(e.target.value);
          const iso = parseDateInput(e.target.value, format);
          if (iso && /\d{4}$/.test(e.target.value.trim())) onChange(iso);
        }}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur();
        }}
        className={`${className} pr-8`}
      />
      <button
        ref={iconRef}
        type="button"
        aria-label="Open calendar"
        title="Pick a date"
        onClick={() => setOpen((o) => !o)}
        className="absolute right-1.5 top-1/2 -translate-y-1/2 p-0.5 rounded text-muted-foreground hover:text-primary cursor-pointer"
      >
        <CalendarDays className="w-4 h-4" />
      </button>
      {open && (
        <CalendarPopover
          anchor={iconRef.current}
          value={value}
          onPick={(iso) => {
            onChange(iso);
            setText(formatDateInput(iso, format));
            setOpen(false);
          }}
          onClose={() => setOpen(false)}
        />
      )}
    </div>
  );
}

function CalendarPopover({
  anchor,
  value,
  onPick,
  onClose,
}: {
  anchor: HTMLElement | null;
  value: string;
  onPick: (iso: string) => void;
  onClose: () => void;
}) {
  const [y0, m0] = (value || todayIso()).split('-').map(Number);
  const [year, setYear] = useState(y0);
  const [month, setMonth] = useState(m0 - 1); // 0-11
  const [view, setView] = useState<'days' | 'months' | 'years'>('days');
  const [pos, setPos] = useState({ left: 0, top: 0 });
  const ref = useRef<HTMLDivElement>(null);
  const wheelAcc = useRef(0);

  // Open just under the icon, left edge lined up with it; nudge back inside the window if needed.
  useLayoutEffect(() => {
    if (!anchor || !ref.current) return;
    const r = anchor.getBoundingClientRect();
    const h = ref.current.offsetHeight;
    const left = Math.max(8, Math.min(r.left, window.innerWidth - POP_W - 8));
    const below = r.bottom + 4;
    const top = below + h > window.innerHeight - 8 ? Math.max(8, r.top - h - 4) : below;
    setPos({ left, top });
  }, [anchor, view]);

  useEffect(() => {
    const down = (e: MouseEvent) => {
      const t = e.target as Node;
      if (!ref.current?.contains(t) && !anchor?.contains(t)) onClose();
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    document.addEventListener('mousedown', down);
    document.addEventListener('keydown', key, true);
    return () => {
      document.removeEventListener('mousedown', down);
      document.removeEventListener('keydown', key, true);
    };
  }, [anchor, onClose]);

  const shiftMonth = (n: number) => {
    const t = year * 12 + month + n;
    setYear(Math.floor(t / 12));
    setMonth(((t % 12) + 12) % 12);
  };
  const step = (dir: number) => {
    if (view === 'days') shiftMonth(dir);
    else if (view === 'months') setYear((y) => y + dir);
    else setYear((y) => y + dir * YEARS_PER_PAGE);
  };

  const pageStart = year - (((year % YEARS_PER_PAGE) + YEARS_PER_PAGE) % YEARS_PER_PAGE);
  const title = view === 'days' ? `${MONTHS[month]} ${year}` : view === 'months' ? `${year}` : `${pageStart} – ${pageStart + YEARS_PER_PAGE - 1}`;

  const iso = (d: number) => `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  const today = todayIso();
  const firstDow = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cell = 'h-7 rounded-md text-xs font-semibold cursor-pointer transition-colors';
  const idle = 'text-foreground hover:bg-muted';
  const on = 'bg-primary text-primary-foreground';

  return createPortal(
    <div
      ref={ref}
      role="dialog"
      aria-label="Calendar"
      style={{ left: pos.left, top: pos.top, width: POP_W }}
      className="fixed z-[100] rounded-lg border border-border bg-popover text-popover-foreground shadow-lg p-2 select-none"
      onWheel={(e) => {
        // One mouse-wheel notch = one month, one year, or a whole page of 16 years.
        wheelAcc.current += e.deltaY;
        if (Math.abs(wheelAcc.current) >= 40) {
          step(Math.sign(wheelAcc.current));
          wheelAcc.current = 0;
        }
      }}
    >
      <div className="flex items-center justify-between mb-1.5">
        <button type="button" aria-label="Previous" onClick={() => step(-1)} className="p-1 rounded-md hover:bg-muted cursor-pointer">
          <ChevronLeft className="w-4 h-4" />
        </button>
        <button
          type="button"
          data-cal-title
          onClick={() => setView(view === 'days' ? 'years' : 'days')}
          className="px-2 py-0.5 rounded-md text-xs font-bold hover:bg-muted cursor-pointer"
          title={view === 'days' ? 'Pick a year' : 'Back to days'}
        >
          {title}
        </button>
        <button type="button" aria-label="Next" onClick={() => step(1)} className="p-1 rounded-md hover:bg-muted cursor-pointer">
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {view === 'days' && (
        <div className="grid grid-cols-7 gap-0.5 text-center">
          {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
            <div key={i} className="text-[10px] font-bold text-muted-foreground py-0.5">
              {d}
            </div>
          ))}
          {Array.from({ length: firstDow }, (_, i) => (
            <div key={`b${i}`} />
          ))}
          {Array.from({ length: daysInMonth }, (_, i) => {
            const d = i + 1;
            const sel = iso(d) === value;
            return (
              <button
                key={d}
                type="button"
                onClick={() => onPick(iso(d))}
                className={`${cell} ${sel ? on : idle} ${!sel && iso(d) === today ? 'ring-1 ring-primary' : ''}`}
              >
                {d}
              </button>
            );
          })}
        </div>
      )}

      {view === 'years' && (
        <div className="grid grid-cols-4 gap-1">
          {Array.from({ length: YEARS_PER_PAGE }, (_, i) => pageStart + i).map((y) => (
            <button
              key={y}
              type="button"
              onClick={() => {
                setYear(y);
                setView('months');
              }}
              className={`${cell} ${y === y0 ? on : idle}`}
            >
              {y}
            </button>
          ))}
        </div>
      )}

      {view === 'months' && (
        <div className="grid grid-cols-4 gap-1">
          {MONTHS.map((m, i) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                setMonth(i);
                setView('days');
              }}
              className={`${cell} ${year === y0 && i === m0 - 1 ? on : idle}`}
            >
              {m}
            </button>
          ))}
        </div>
      )}

      <div className="flex justify-between items-center mt-1.5 pt-1.5 border-t border-border/60">
        <span className="text-[10px] text-muted-foreground">Scroll to move faster</span>
        <button type="button" onClick={() => onPick(today)} className="px-2 py-0.5 rounded-md text-[11px] font-semibold text-primary hover:bg-primary/10 cursor-pointer">
          Today
        </button>
      </div>
    </div>,
    document.body,
  );
}
