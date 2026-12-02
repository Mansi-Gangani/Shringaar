/** Calendar dates are handled as local `YYYY-MM-DD` strings to avoid time-zone drift. */
export function toISODate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
export function fromISODate(s: string): Date {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}
export function addDays(s: string, n: number): string {
  const d = fromISODate(s); d.setDate(d.getDate() + n); return toISODate(d)
}
export const todayISO = () => toISODate(new Date())
/** Monday of the week containing the date. */
export function startOfWeek(s: string): string {
  return addDays(s, -((fromISODate(s).getDay() + 6) % 7))
}
export const weekDays = (s: string) => Array.from({ length: 7 }, (_, i) => addDays(startOfWeek(s), i))
/** Full Monday-to-Sunday weeks covering the month of the date. */
export function monthGrid(s: string): string[] {
  const d = fromISODate(s)
  const first = toISODate(new Date(d.getFullYear(), d.getMonth(), 1))
  const last = toISODate(new Date(d.getFullYear(), d.getMonth() + 1, 0))
  const days: string[] = []
  for (let day = startOfWeek(first); day <= addDays(startOfWeek(last), 6); day = addDays(day, 1)) days.push(day)
  return days
}
export function addMonths(s: string, n: number): string {
  const d = fromISODate(s); return toISODate(new Date(d.getFullYear(), d.getMonth() + n, 1))
}
export const formatDate = (s: string, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' }) =>
  new Intl.DateTimeFormat('en-IN', opts).format(s.length === 10 ? fromISODate(s) : new Date(s))
