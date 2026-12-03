export function formatHours(n: number): string {
  return n.toFixed(2)
}

import { getLocale, intlTag } from '../i18n'

// Amounts are US dollars for now (a per-user currency setting comes later).
// Spanish shows 'US$' so it can't be read as a local peso '$'.
export function currencySymbol(): string {
  return getLocale() === 'es' ? 'US$' : '$'
}

/** '$9,240' — whole dollars for stat cards and breakdown rows. */
export function formatMoney(n: number): string {
  const num = new Intl.NumberFormat(intlTag(), { maximumFractionDigits: 0 }).format(Math.round(n))
  return `${currencySymbol()}${num}`
}

/** '$78.14' — exact, for rates and averages. */
export function formatMoneyExact(n: number): string {
  const num = new Intl.NumberFormat(intlTag(), { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n)
  return `${currencySymbol()}${num}`
}

/** Snap to the nearest quarter hour. */
export function snapQuarter(n: number): number {
  return Math.round(n * 4) / 4
}

export function parseHours(raw: string): number | null {
  const n = Number(raw.replace(',', '.'))
  if (!Number.isFinite(n) || n <= 0) return null
  return n
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('')
}
