import { addDays, formatShort, today } from '../lib/dates'
import './DateStepper.css'

interface Props {
  value: string
  onChange: (date: string) => void
}

/** Segmented ‹ date › stepper with Today / Yesterday shortcuts. Never steps past today. */
export function DateStepper({ value, onChange }: Props) {
  const isToday = value === today()
  return (
    <div className="date-stepper">
      <div className="date-stepper__group">
        <button className="date-stepper__arrow" onClick={() => onChange(addDays(value, -1))} aria-label="Previous day">
          ‹
        </button>
        <span className="date-stepper__date mono">{formatShort(value)}</span>
        <button
          className="date-stepper__arrow"
          onClick={() => onChange(addDays(value, 1))}
          disabled={isToday}
          aria-label="Next day"
        >
          ›
        </button>
      </div>
      <button className="btn btn--outline btn--toolbar" onClick={() => onChange(today())} disabled={isToday}>
        Today
      </button>
      <button className="btn btn--quiet btn--toolbar" onClick={() => onChange(addDays(today(), -1))}>
        Yesterday
      </button>
    </div>
  )
}
