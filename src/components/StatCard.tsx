import './StatCard.css'

interface Props {
  label: string
  value: string
  sub: string
}

export function StatCard({ label, value, sub }: Props) {
  return (
    <div className="stat-card card">
      <div className="stat-card__label">{label}</div>
      <div className="stat-card__value mono">{value}</div>
      <div className="stat-card__sub mono">{sub}</div>
    </div>
  )
}
