/**
 * Time maths for the four views. Each view is a set of dots:
 *   Day   — 24 dots, one per hour
 *   Month — one dot per day of the month
 *   Year  — one dot per day of the year
 *   Life  — one dot per month of your lifespan
 * "passed" is the number of fully elapsed dots; the next dot is the live one.
 */
export type Mode = 'life' | 'year' | 'month' | 'day';
export type Display = 'percent' | 'count';

export const MODES: { value: Mode; label: string }[] = [
  { value: 'life', label: 'Life' },
  { value: 'year', label: 'Year' },
  { value: 'month', label: 'Month' },
  { value: 'day', label: 'Day' },
];

export type Progress = {
  total: number;
  passed: number;
  /** 0..1, precise to the minute */
  fraction: number;
  /** remaining amount in the view's natural unit, e.g. 26 (days) */
  left: number;
  leftUnit: string;
  /** small line under the big number, e.g. "Sun, 6 Dec" or "Age 21" */
  caption: string;
};

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const MONTHS_SHORT = MONTHS.map((m) => m.slice(0, 3));
export const MONTH_NAMES = MONTHS;
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const daysInMonth = (y: number, m: number) => new Date(y, m + 1, 0).getDate();
export const daysInYear = (y: number) => (new Date(y, 1, 29).getMonth() === 1 ? 366 : 365);
export const dayOfYear = (d: Date) => Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(d.getFullYear(), 0, 1)) / 864e5);

export const shortDate = (d: Date) => `${DAYS[d.getDay()]}, ${d.getDate()} ${MONTHS_SHORT[d.getMonth()]}`;
const plural = (n: number, w: string) => `${w}${n === 1 ? '' : 's'}`;

/** Whole years between birth and now. */
export function ageOn(birth: Date, now: Date) {
  let a = now.getFullYear() - birth.getFullYear();
  if (now.getMonth() < birth.getMonth() || (now.getMonth() === birth.getMonth() && now.getDate() < birth.getDate())) a--;
  return Math.max(0, a);
}

export function parseBirth(iso: string | null) {
  if (!iso) return null;
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function progress(mode: Mode, now: Date, birth: Date | null, lifespan: number): Progress {
  const minutes = now.getHours() * 60 + now.getMinutes();
  if (mode === 'day') {
    const fraction = minutes / 1440;
    return { total: 24, passed: now.getHours(), fraction, left: 24 - now.getHours(), leftUnit: plural(24 - now.getHours(), 'hour'), caption: shortDate(now) };
  }
  if (mode === 'month') {
    const total = daysInMonth(now.getFullYear(), now.getMonth());
    const passed = now.getDate() - 1;
    return { total, passed, fraction: (passed + minutes / 1440) / total, left: total - passed, leftUnit: plural(total - passed, 'day'), caption: MONTHS[now.getMonth()] };
  }
  if (mode === 'year') {
    const total = daysInYear(now.getFullYear());
    const passed = dayOfYear(now);
    return { total, passed, fraction: (passed + minutes / 1440) / total, left: total - passed, leftUnit: plural(total - passed, 'day'), caption: String(now.getFullYear()) };
  }
  // life, in months
  const total = Math.max(12, lifespan * 12);
  if (!birth) return { total, passed: 0, fraction: 0, left: lifespan, leftUnit: plural(lifespan, 'year'), caption: 'Set your birthday' };
  const months = (now.getFullYear() - birth.getFullYear()) * 12 + (now.getMonth() - birth.getMonth()) - (now.getDate() < birth.getDate() ? 1 : 0);
  const passed = Math.min(total, Math.max(0, months));
  const age = ageOn(birth, now);
  const left = Math.max(0, lifespan - age);
  return { total, passed, fraction: passed / total, left, leftUnit: plural(left, 'year'), caption: `Age ${age}` };
}

/** The header's big line: "60%" or "26 days left". */
export function headline(p: Progress, display: Display) {
  return display === 'percent' ? `${Math.floor(p.fraction * 100)}%` : `${p.left} ${p.leftUnit} left`;
}

/** What a single dot stands for, shown while scrubbing. */
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
/** "Saturday, 4 July" */
export const longDate = (d: Date) => `${WEEKDAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]}`;
const sameDay = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
const daysBetween = (a: Date, b: Date) => Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 864e5);
/** "Today", "Yesterday", "3 days ago", "In 12 days" */
const relative = (d: Date, now: Date) => {
  const n = daysBetween(now, d);
  if (n === 0) return 'Today';
  if (n === -1) return 'Yesterday';
  if (n === 1) return 'Tomorrow';
  return n < 0 ? `${-n} ${plural(-n, 'day')} ago` : `In ${n} ${plural(n, 'day')}`;
};

/** What one dot stands for: a title ("Saturday, 4 July") and a detail line. */
export function describeDot(mode: Mode, index: number, now: Date, birth: Date | null) {
  if (mode === 'day') {
    const h = index % 12 === 0 ? 12 : index % 12;
    const hour = now.getHours();
    const detail = index < hour ? `${hour - index} ${plural(hour - index, 'hour')} ago` : index === hour ? 'This hour' : `In ${index - hour} ${plural(index - hour, 'hour')}`;
    return { title: `${h}:00 ${index < 12 ? 'AM' : 'PM'}`, caption: detail };
  }
  if (mode === 'month') {
    const d = new Date(now.getFullYear(), now.getMonth(), index + 1);
    return { title: longDate(d), caption: sameDay(d, now) ? 'Today' : relative(d, now) };
  }
  if (mode === 'year') {
    const d = new Date(now.getFullYear(), 0, index + 1);
    const total = daysInYear(now.getFullYear());
    return { title: longDate(d), caption: sameDay(d, now) ? `Today · Day ${index + 1} of ${total}` : `Day ${index + 1} · ${relative(d, now)}` };
  }
  if (!birth) return { title: `Month ${index + 1}`, caption: 'Set your birthday' };
  const d = new Date(birth.getFullYear(), birth.getMonth() + index, 1);
  return { title: `${MONTHS[d.getMonth()]} ${d.getFullYear()}`, caption: `Age ${Math.floor(index / 12)}` };
}

/** One-line summary used by the Lock Screen widget and sharing. */
export function summaryLine(mode: Mode, p: Progress) {
  const pct = Math.floor(p.fraction * 100);
  const what = { day: 'of the day', month: 'of the month', year: 'of the year', life: 'of your life' }[mode];
  return `${pct}% ${what} passed`;
}
