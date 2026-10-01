export function formatHours(n: number): string {
  return n.toFixed(2)
}

const gbp = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 0 })
const gbpExact = new Intl.NumberFormat('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/** '£9,240' — whole pounds for stat cards and breakdown rows. */
export function formatMoney(n: number): string {
  return `£${gbp.format(Math.round(n))}`
}

/** '£78.14' — exact, for rates and averages. */
export function formatMoneyExact(n: number): string {
  return `£${gbpExact.format(n)}`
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
