import { daysBetween } from './insuranceMath';

export { daysBetween };

const parts = (iso: string) => iso.split('-').map(Number) as [number, number, number];
const isLeap = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;

/** Day number in its year (Jan 1 = 1), days left after it, and whether it's a leap year. */
export function dayOfYear(iso: string) {
  const [y] = parts(iso);
  const day = daysBetween(`${y}-01-01`, iso) + 1;
  const total = isLeap(y) ? 366 : 365;
  return { day, daysLeft: total - day, total, leap: isLeap(y) };
}

/** `n` whole months after iso, clamped to the month's last day (Jan 31 + 1 month = Feb 28/29). */
export function addMonths(iso: string, n: number) {
  const [y, m, d] = parts(iso);
  const first = new Date(Date.UTC(y, m - 1 + n, 1));
  const lastDay = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  return new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth(), Math.min(d, lastDay))).toISOString().slice(0, 10);
}

/** Difference between two dates as total days, weeks + days, and years/months/days. */
export function dateDifference(from: string, to: string, includeEndDay = false) {
  const sign = daysBetween(from, to) < 0 ? -1 : 1;
  const [a, b] = sign < 0 ? [to, from] : [from, to];
  const days = daysBetween(a, b) + (includeEndDay ? 1 : 0);
  const [y1, m1] = parts(a);
  const [y2, m2] = parts(b);
  let total = (y2 - y1) * 12 + (m2 - m1);
  if (addMonths(a, total) > b) total -= 1;
  const remDays = daysBetween(addMonths(a, total), b) + (includeEndDay ? 1 : 0);
  return { sign, days: sign * days, weeks: Math.floor(days / 7), weekDays: days % 7, years: Math.floor(total / 12), months: total % 12, remDays };
}

/** The date `n` days after (or before, if negative) iso. */
export function addDays(iso: string, n: number) {
  const [y, m, d] = parts(iso);
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return t.toISOString().slice(0, 10);
}

export const todayIso = () => {
  const t = new Date();
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
};

export type DateFormat = 'mdy' | 'dmy';

const pad = (n: number) => String(n).padStart(2, '0');

/** ISO → "12/31/2026" (mdy) or "31/12/2026" (dmy). */
export function formatDateInput(iso: string, fmt: DateFormat = 'mdy') {
  const [y, m, d] = parts(iso);
  if (!y || !m || !d) return '';
  return fmt === 'dmy' ? `${pad(d)}/${pad(m)}/${y}` : `${pad(m)}/${pad(d)}/${y}`;
}

/** Typed text → ISO, or null if it isn't a real date. Accepts / - . or no separators, and 2-digit years (20xx). */
export function parseDateInput(text: string, fmt: DateFormat = 'mdy'): string | null {
  const t = text.trim();
  let bits = t.split(/[/.\-\s]+/).filter(Boolean);
  if (bits.length === 1 && /^\d{8}$/.test(t)) bits = [t.slice(0, 2), t.slice(2, 4), t.slice(4)];
  if (bits.length !== 3 || bits.some((b) => !/^\d+$/.test(b))) return null;
  let [a, b, y] = bits.map(Number);
  if (bits[2].length <= 2) y += 2000;
  const [m, d] = fmt === 'dmy' ? [b, a] : [a, b];
  if (y < 1 || m < 1 || m > 12 || d < 1) return null;
  if (d > new Date(Date.UTC(y, m, 0)).getUTCDate()) return null;
  return `${String(y).padStart(4, '0')}-${pad(m)}-${pad(d)}`;
}
