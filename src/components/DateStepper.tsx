import { addDays, formatShort, today } from '../lib/dates'
import { useI18n } from '../i18n'
import './DateStepper.css'

interface Props {
  value: string
  onChange: (date: string) => void
}

/** Segmented ‹ date › stepper with Today / Yesterday shortcuts. Never steps past today. */
export function DateStepper({ value, onChange }: Props) {
  const { t } = useI18n()
  const isToday = value === today()
  return (
    <div className="date-stepper">
      <div className="date-stepper__group">
        <button className="date-stepper__arrow" onClick={() => onChange(addDays(value, -1))} aria-label={t.dates.previousDay}>
          ‹
        </button>
        <span className="date-stepper__date mono">{formatShort(value)}</span>
        <button
          className="date-stepper__arrow"
          onClick={() => onChange(addDays(value, 1))}
          disabled={isToday}
          aria-label={t.dates.nextDay}
        >
          ›
        </button>
      </div>
      <button className="btn btn--outline btn--toolbar" onClick={() => onChange(today())} disabled={isToday}>
        {t.dates.today}
      </button>
      <button className="btn btn--quiet btn--toolbar" onClick={() => onChange(addDays(today(), -1))}>
        {t.dates.yesterday}
      </button>
    </div>
  )
}
