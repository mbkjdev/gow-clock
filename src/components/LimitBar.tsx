import './LimitBar.css'

interface Props {
  used: number
  limit?: number
}

/**
 * 6px progress bar with three states:
 * under 80% → ok; 80–100% → warn; over → split over / over-excess,
 * widths computed against the total used.
 * Renders nothing when there is no limit.
 */
export function LimitBar({ used, limit }: Props) {
  if (limit === undefined || limit <= 0) return null
  const ratio = used / limit
  if (ratio > 1) {
    const withinPct = (limit / used) * 100
    return (
      <div className="limit-bar">
        <div className="limit-bar__fill limit-bar__fill--over" style={{ width: `${withinPct}%` }} />
        <div className="limit-bar__fill limit-bar__fill--excess" style={{ width: `${100 - withinPct}%` }} />
      </div>
    )
  }
  const cls = ratio >= 0.8 ? 'limit-bar__fill--warn' : 'limit-bar__fill--ok'
  return (
    <div className="limit-bar">
      <div className={`limit-bar__fill ${cls}`} style={{ width: `${Math.min(ratio, 1) * 100}%` }} />
    </div>
  )
}
