import { fromISO } from '../lib/dates'
import { formatHours } from '../lib/format'
import './DayBars.css'

interface Props {
  days: { date: string; hours: number }[]
  highlightDate?: string
}

/** Bar strip for the period; zero days render a 2px stub so gaps read as gaps. */
export function DayBars({ days, highlightDate }: Props) {
  const max = Math.max(...days.map((d) => d.hours), 1)
  // Axis labels at 1 / 8 / 15 / 22 / last.
  const ticks = new Set<number>()
  if (days.length > 0) {
    const last = fromISO(days[days.length - 1].date).getDate()
    for (const n of [1, 8, 15, 22, last]) if (n <= last) ticks.add(n)
  }

  return (
    <div className="day-bars">
      <div className="day-bars__strip">
        {days.map((d) => {
          const h = d.hours > 0 ? Math.max((d.hours / max) * 76, 4) : 2
          const cls =
            d.date === highlightDate
              ? ' day-bars__bar--today'
              : d.hours === 0
                ? ' day-bars__bar--zero'
                : ''
          return (
            <div
              key={d.date}
              className={`day-bars__bar${cls}`}
              style={{ height: `${h}px` }}
              title={`${d.date} · ${formatHours(d.hours)} h`}
            />
          )
        })}
      </div>
      <div className="day-bars__axis mono">
        {[...ticks].sort((a, b) => a - b).map((n) => (
          <span key={n}>{n}</span>
        ))}
      </div>
    </div>
  )
}
