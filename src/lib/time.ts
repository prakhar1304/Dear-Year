/** Time helpers. `now()` honours the "time travel" preview so users can feel January 1st early. */

let travelTo: number | null = null

export function setTimeTravel(ts: number | null) {
  travelTo = ts
}

export function now(): Date {
  if (travelTo == null) return new Date()
  return new Date(travelTo)
}

export const pad = (n: number) => String(n).padStart(2, '0')

export function isoDay(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function parseDay(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function today(): string {
  return isoDay(now())
}

export function dayOfYear(d: Date): number {
  const start = new Date(d.getFullYear(), 0, 0)
  return Math.floor((d.getTime() - start.getTime()) / 86_400_000)
}

export function daysInYear(y: number): number {
  return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0 ? 366 : 365
}

export function daysInMonth(y: number, m: number): number {
  return new Date(y, m + 1, 0).getDate()
}

/** The moment a year's capsule unseals: 00:00 on 1 January of the next year. */
export function unsealAt(year: number): Date {
  return new Date(year + 1, 0, 1, 0, 0, 0)
}

export function isYearOpen(year: number): boolean {
  return now().getTime() >= unsealAt(year).getTime()
}

export function countdown(to: Date) {
  const ms = Math.max(0, to.getTime() - now().getTime())
  const s = Math.floor(ms / 1000)
  return {
    total: ms,
    days: Math.floor(s / 86400),
    hours: Math.floor((s % 86400) / 3600),
    minutes: Math.floor((s % 3600) / 60),
    seconds: s % 60,
  }
}

export const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]
export const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

export function fmtLong(iso: string): string {
  const d = parseDay(iso)
  return `${WEEKDAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]}`
}

export function fmtShort(iso: string): string {
  const d = parseDay(iso)
  return `${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}`
}

export function postmark(iso: string): string {
  const d = parseDay(iso)
  return `${pad(d.getDate())} ${MONTHS[d.getMonth()].slice(0, 3).toUpperCase()} ${String(d.getFullYear()).slice(2)}`
}

export function greeting(d = now()): string {
  const h = d.getHours()
  if (h < 5) return 'Still up'
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  if (h < 21) return 'Good evening'
  return 'Good night'
}

export function roman(n: number): string {
  const map: [number, string][] = [
    [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I'],
  ]
  let out = ''
  let v = n
  if (v >= 10) {
    out += 'X'.repeat(Math.floor(v / 10))
    v %= 10
  }
  for (const [num, sym] of map.slice(1)) {
    while (v >= num) {
      out += sym
      v -= num
    }
  }
  return out
}

export function ordinal(n: number): string {
  const s = ['th', 'st', 'nd', 'rd']
  const v = n % 100
  return n + (s[(v - 20) % 10] || s[v] || s[0])
}

export function fmtDuration(sec: number): string {
  const s = Math.round(sec)
  return `${Math.floor(s / 60)}:${pad(s % 60)}`
}

export function uid(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)
}
