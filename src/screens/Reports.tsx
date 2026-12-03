import { useMemo, useState } from 'react'
import type { Store } from '../lib/store'
import type { Period, PeriodKind } from '../types'
import { eachDay, formatRange, isWorkingDay, lastMonthBounds, thisMonthBounds, today } from '../lib/dates'
import { formatHours, formatMoney, formatMoneyExact } from '../lib/format'
import { entriesToCSV, downloadCSV } from '../lib/csv'
import { SegmentedControl } from '../components/SegmentedControl'
import { StatCard } from '../components/StatCard'
import { DayBars } from '../components/DayBars'
import { LimitBar } from '../components/LimitBar'
import { useI18n } from '../i18n'
import './Reports.css'

interface Props {
  store: Store
}

function periodFor(kind: PeriodKind, prev: Period): Period {
  if (kind === 'thisMonth') return { kind, ...thisMonthBounds() }
  if (kind === 'lastMonth') return { kind, ...lastMonthBounds() }
  return { ...prev, kind: 'custom' }
}

export function Reports({ store }: Props) {
  const { t } = useI18n()
  const [period, setPeriod] = useState<Period>({ kind: 'thisMonth', ...thisMonthBounds() })
  const [expanded, setExpanded] = useState<Set<string>>(() => {
    try {
      return new Set(JSON.parse(sessionStorage.getItem('hours.expandedClients') || '[]'))
    } catch {
      return new Set()
    }
  })

  const toggleClient = (id: string) => {
    setExpanded((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      try {
        sessionStorage.setItem('hours.expandedClients', JSON.stringify([...next]))
      } catch {
        // session-only convenience
      }
      return next
    })
  }

  const projectById = useMemo(() => new Map(store.projects.map((p) => [p.id, p])), [store.projects])

  const entries = useMemo(
    () => store.entries.filter((e) => e.date >= period.from && e.date <= period.to),
    [store.entries, period],
  )

  const totals = useMemo(() => {
    const hoursTotal = entries.reduce((s, e) => s + e.hours, 0)
    const daysLogged = new Set(entries.map((e) => e.date)).size
    const workingDays = eachDay(period.from, period.to).filter(isWorkingDay).length
    let billable = 0
    let billableHours = 0
    for (const e of entries) {
      const rate = projectById.get(e.projectId)?.rate
      if (rate != null) {
        billable += e.hours * rate
        billableHours += e.hours
      }
    }
    const anyRate = store.projects.some((p) => p.rate != null)
    return { hoursTotal, daysLogged, workingDays, billable, billableHours, anyRate }
  }, [entries, period, projectById, store.projects])

  const days = useMemo(() => {
    const byDate = new Map<string, number>()
    for (const e of entries) byDate.set(e.date, (byDate.get(e.date) ?? 0) + e.hours)
    return eachDay(period.from, period.to).map((date) => ({ date, hours: byDate.get(date) ?? 0 }))
  }, [entries, period])

  const clientRows = useMemo(() => {
    return store.clients
      .filter((c) => !c.archived)
      .map((client) => {
        const clientProjects = store.projects.filter((p) => p.clientId === client.id)
        const projectRows = clientProjects
          .map((p) => {
            const used = entries.filter((e) => e.projectId === p.id).reduce((s, e) => s + e.hours, 0)
            const amount = p.rate != null ? used * p.rate : null
            return { project: p, used, amount }
          })
          .filter((r) => r.used > 0)
        const used = projectRows.reduce((s, r) => s + r.used, 0)
        return { client, projectRows, used }
      })
      .filter((r) => r.used > 0)
      .sort((a, b) => b.used - a.used)
  }, [store.clients, store.projects, entries])

  const exportCSV = () => {
    downloadCSV(`hours-${period.from}-to-${period.to}.csv`, entriesToCSV(entries, store.projects, store.clients))
  }

  return (
    <div className="reports">
      <div className="reports__toolbar">
        <SegmentedControl
          options={[
            { value: 'thisMonth', label: t.reports.thisMonth },
            { value: 'lastMonth', label: t.reports.lastMonth },
            { value: 'custom', label: t.reports.custom },
          ]}
          value={period.kind}
          onChange={(kind) => setPeriod((p) => periodFor(kind, p))}
        />
        <div className="reports__range">
          <input
            className="input mono reports__date-input"
            value={period.from}
            disabled={period.kind !== 'custom'}
            onChange={(e) => setPeriod((p) => ({ ...p, from: e.target.value }))}
          />
          <span className="reports__range-to">{t.reports.rangeTo}</span>
          <input
            className="input mono reports__date-input"
            value={period.to}
            disabled={period.kind !== 'custom'}
            onChange={(e) => setPeriod((p) => ({ ...p, to: e.target.value }))}
          />
        </div>
        <button className="btn btn--quiet btn--sm reports__export" onClick={exportCSV}>
          {t.reports.exportCsv}
        </button>
      </div>

      <div className="reports__stats">
        <StatCard
          label={t.reports.hoursInPeriod}
          value={formatHours(totals.hoursTotal)}
          sub={t.reports.daysOfWorkingDays(totals.daysLogged, totals.workingDays)}
        />
        {totals.anyRate && (
          <StatCard
            label={t.reports.billable}
            value={formatMoney(totals.billable)}
            sub={totals.billableHours > 0 ? t.reports.avgPerHour(formatMoneyExact(totals.billable / totals.billableHours)) : '—'}
          />
        )}
        <StatCard
          label={t.reports.dailyAverage}
          value={totals.daysLogged > 0 ? formatHours(totals.hoursTotal / totals.daysLogged) : '0.00'}
          sub={t.reports.onDaysLogged}
        />
      </div>

      <div className="card reports__per-day">
        <div className="reports__card-head">
          <span className="reports__card-title">{t.reports.perDay}</span>
          <span className="reports__card-caption mono">{formatRange(period.from, period.to)}</span>
        </div>
        <DayBars days={days} highlightDate={today()} />
      </div>

      {clientRows.length > 0 && (
        <div className="card reports__breakdown">
          {clientRows.map(({ client, projectRows, used }) => {
            const limit = client.monthlyLimit
            const over = limit !== undefined && used > limit
            const isOpen = expanded.has(client.id)
            return (
              <section key={client.id} className="reports__client">
                <button className="reports__client-head" onClick={() => toggleClient(client.id)}>
                  <span className={`reports__caret${isOpen ? ' reports__caret--open' : ''}`}>
                    {isOpen ? '▾' : '▸'}
                  </span>
                  <span className="reports__client-name">{client.name}</span>
                  {limit === undefined && <span className="reports__no-limit mono">{t.reports.noLimit}</span>}
                  <span className={`reports__client-numbers mono${over ? ' reports__client-numbers--over' : ''}`}>
                    <span className="reports__client-used">{formatHours(used)}</span>
                    {limit !== undefined && (
                      <span className="reports__client-meta">
                        {over
                          ? ` / ${formatHours(limit)} h · ${t.reports.overBy(formatHours(used - limit))}`
                          : ` / ${formatHours(limit)} h · ${Math.round((used / limit) * 100)}%`}
                      </span>
                    )}
                  </span>
                </button>
                <LimitBar used={used} limit={limit} />
                {isOpen && (
                  <div className="reports__projects">
                    {projectRows.map(({ project, used: pUsed, amount }) => (
                      <div key={project.id} className="reports__project-row">
                        <span className="reports__project-name">{project.name}</span>
                        <span className="mono reports__project-hours">{formatHours(pUsed)}</span>
                        <span className="mono reports__project-amount">{amount != null ? formatMoney(amount) : ''}</span>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )
          })}
        </div>
      )}
    </div>
  )
}
