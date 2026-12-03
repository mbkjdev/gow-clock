import { useMemo, useState } from 'react'
import type { Client, Project } from '../types'
import { useI18n } from '../i18n'
import './ProjectPicker.css'

interface Props {
  projects: Project[] // active only
  clients: Client[]
  recentIds: string[] // most-recently-used first
  value: string | null
  onChange: (projectId: string) => void
}

function Chip({
  client,
  project,
  selected,
  onClick,
}: {
  client: string
  project: string
  selected: boolean
  onClick: () => void
}) {
  return (
    <button className={`project-chip${selected ? ' project-chip--selected' : ''}`} onClick={onClick}>
      <span className="project-chip__client eyebrow">{client}</span>
      <span className="project-chip__name">{project}</span>
    </button>
  )
}

/**
 * Recent-first chips with a dashed "All projects (n)" overflow that expands
 * to the full list grouped by client. No searchable dropdown.
 */
export function ProjectPicker({ projects, clients, recentIds, value, onChange }: Props) {
  const { t } = useI18n()
  const [showAll, setShowAll] = useState(false)
  const clientById = useMemo(() => new Map(clients.map((c) => [c.id, c])), [clients])

  const sorted = useMemo(() => {
    const alpha = [...projects].sort((a, b) => {
      const ca = clientById.get(a.clientId)?.name ?? ''
      const cb = clientById.get(b.clientId)?.name ?? ''
      return ca.localeCompare(cb) || a.name.localeCompare(b.name)
    })
    const recent = recentIds.map((id) => alpha.find((p) => p.id === id)).filter((p): p is Project => Boolean(p))
    const rest = alpha.filter((p) => !recentIds.includes(p.id))
    return { recent, rest, alpha }
  }, [projects, recentIds, clientById])

  const visible = sorted.recent.length > 0 ? sorted.recent : sorted.alpha.slice(0, 6)
  const hiddenCount = projects.length - visible.length

  const groups = useMemo(() => {
    const byClient = new Map<string, Project[]>()
    for (const p of sorted.alpha) {
      const list = byClient.get(p.clientId) ?? []
      list.push(p)
      byClient.set(p.clientId, list)
    }
    return [...byClient.entries()]
  }, [sorted.alpha])

  return (
    <div className="project-picker">
      <div className="project-picker__label-row">
        <span className="field-label">{t.picker.project}</span>
        <span className="project-picker__hint mono">{t.picker.recentFirst}</span>
      </div>

      {!showAll ? (
        <div className="project-picker__chips">
          {visible.map((p) => (
            <Chip
              key={p.id}
              client={clientById.get(p.clientId)?.name ?? ''}
              project={p.name}
              selected={value === p.id}
              onClick={() => onChange(p.id)}
            />
          ))}
          {hiddenCount > 0 && (
            <button className="project-chip project-chip--dashed" onClick={() => setShowAll(true)}>
              <span className="project-chip__name">{t.picker.allProjects(projects.length)}</span>
            </button>
          )}
        </div>
      ) : (
        <div className="project-picker__all">
          {groups.map(([clientId, list]) => (
            <div key={clientId} className="project-picker__group">
              <div className="eyebrow">{clientById.get(clientId)?.name}</div>
              <div className="project-picker__chips">
                {list.map((p) => (
                  <Chip
                    key={p.id}
                    client={clientById.get(p.clientId)?.name ?? ''}
                    project={p.name}
                    selected={value === p.id}
                    onClick={() => {
                      onChange(p.id)
                      setShowAll(false)
                    }}
                  />
                ))}
              </div>
            </div>
          ))}
          <button className="link-action" onClick={() => setShowAll(false)}>
            {t.picker.showRecentOnly}
          </button>
        </div>
      )}
    </div>
  )
}
