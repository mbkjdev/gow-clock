// All dates are plain 'YYYY-MM-DD' strings — no timezone handling anywhere.
import { intlTag } from '../i18n'

// Day and month names come from Intl in the current language; the order
// stays 'Wed 27 Aug' / 'mié 27 ago' as in the design.
function dayName(d: Date): string {
  return new Intl.DateTimeFormat(intlTag(), { weekday: 'short' }).format(d).replace(/\.$/, '')
}
function monthName(d: Date): string {
  return new Intl.DateTimeFormat(intlTag(), { month: 'short' }).format(d).replace(/\.$/, '')
}

export function toISO(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function fromISO(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function today(): string {
  return toISO(new Date())
}

export function addDays(iso: string, days: number): string {
  const d = fromISO(iso)
  d.setDate(d.getDate() + days)
  return toISO(d)
}

/** 'Wed 27 Aug' */
export function formatShort(iso: string): string {
  const d = fromISO(iso)
  return `${dayName(d)} ${d.getDate()} ${monthName(d)}`
}

/** '1–31 Aug' style range caption */
export function formatRange(from: string, to: string): string {
  const a = fromISO(from)
  const b = fromISO(to)
  if (a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear()) {
    return `${a.getDate()}–${b.getDate()} ${monthName(b)}`
  }
  return `${a.getDate()} ${monthName(a)} – ${b.getDate()} ${monthName(b)}`
}

export function monthBounds(ref: Date): { from: string; to: string } {
  const from = new Date(ref.getFullYear(), ref.getMonth(), 1)
  const to = new Date(ref.getFullYear(), ref.getMonth() + 1, 0)
  return { from: toISO(from), to: toISO(to) }
}

export function thisMonthBounds(): { from: string; to: string } {
  return monthBounds(new Date())
}

export function lastMonthBounds(): { from: string; to: string } {
  const now = new Date()
  return monthBounds(new Date(now.getFullYear(), now.getMonth() - 1, 1))
}

/** Every ISO date in [from, to], inclusive. */
export function eachDay(from: string, to: string): string[] {
  const out: string[] = []
  let cur = from
  while (cur <= to) {
    out.push(cur)
    cur = addDays(cur, 1)
  }
  return out
}

export function isWorkingDay(iso: string): boolean {
  const dow = fromISO(iso).getDay()
  return dow !== 0 && dow !== 6
}
