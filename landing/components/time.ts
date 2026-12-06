/** The same time maths as the app, for the live phones on the page. */
export type Mode = 'life' | 'year' | 'month' | 'day';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const daysInYear = (y: number) => (new Date(y, 1, 29).getMonth() === 1 ? 366 : 365);
const dayOfYear = (d: Date) => Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(d.getFullYear(), 0, 1)) / 864e5);
export const shortDate = (d: Date) => `${DAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}`;

/** Demo life: born 2001, an 80-year lifespan. */
const BIRTH = new Date(2001, 2, 14);
const LIFESPAN = 80;

export function progress(mode: Mode, now: Date) {
  const mins = now.getHours() * 60 + now.getMinutes();
  if (mode === 'day') return { total: 24, passed: now.getHours(), fraction: mins / 1440, left: `${24 - now.getHours()} hours left`, caption: shortDate(now) };
  if (mode === 'month') {
    const total = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const passed = now.getDate() - 1;
    return { total, passed, fraction: (passed + mins / 1440) / total, left: `${total - passed} days left`, caption: MONTHS[now.getMonth()] };
  }
  if (mode === 'year') {
    const total = daysInYear(now.getFullYear());
    const passed = dayOfYear(now);
    return { total, passed, fraction: (passed + mins / 1440) / total, left: `${total - passed} days left`, caption: String(now.getFullYear()) };
  }
  const total = LIFESPAN * 12;
  const passed = (now.getFullYear() - BIRTH.getFullYear()) * 12 + now.getMonth() - BIRTH.getMonth();
  const age = Math.floor(passed / 12);
  return { total, passed, fraction: passed / total, left: `${LIFESPAN - age} years left`, caption: `Age ${age}` };
}
