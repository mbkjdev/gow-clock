import { useEffect, useRef, useState } from 'react'
import type { Client, Entry, Project } from '../types'
import { formatHours, parseHours, snapQuarter } from '../lib/format'
import { useI18n } from '../i18n'
import './EntryRow.css'

interface Props {
  entry: Entry
  project?: Project
  client?: Client
  projects: Project[]
  clients: Client[]
  editing: boolean
  onEdit: () => void
  onSave: (patch: { projectId: string; hours: number; note?: string }) => void
  onCancel: () => void
  onDelete: () => void
}

export function EntryRow({ entry, project, client, projects, clients, editing, onEdit, onSave, onCancel, onDelete }: Props) {
  const { t } = useI18n()
  const [draftProjectId, setDraftProjectId] = useState(entry.projectId)
  const [draftNote, setDraftNote] = useState(entry.note ?? '')
  const [draftHours, setDraftHours] = useState(formatHours(entry.hours))
  const [invalid, setInvalid] = useState(false)
  const hoursRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (editing) {
      setDraftProjectId(entry.projectId)
      setDraftNote(entry.note ?? '')
      setDraftHours(formatHours(entry.hours))
      setInvalid(false)
      hoursRef.current?.focus()
    }
  }, [editing, entry])

  const save = () => {
    const h = parseHours(draftHours)
    if (h === null) {
      setInvalid(true)
      return
    }
    onSave({ projectId: draftProjectId, hours: snapQuarter(h), note: draftNote.trim() || undefined })
  }

  const clientName = (p: Project) => clients.find((c) => c.id === p.clientId)?.name ?? ''

  if (editing) {
    return (
      <div
        className="entry-row entry-row--editing"
        onKeyDown={(e) => {
          if (e.key === 'Enter') save()
          if (e.key === 'Escape') onCancel()
        }}
      >
        <select className="input entry-row__select" value={draftProjectId} onChange={(e) => setDraftProjectId(e.target.value)}>
          {projects
            .filter((p) => !p.archived || p.id === entry.projectId)
            .map((p) => (
              <option key={p.id} value={p.id}>
                {clientName(p)} → {p.name}
              </option>
            ))}
        </select>
        <input
          className="input entry-row__note-input"
          value={draftNote}
          placeholder={t.common.note}
          onChange={(e) => setDraftNote(e.target.value)}
        />
        <input
          ref={hoursRef}
          className={`input mono entry-row__hours-input${invalid ? ' input--invalid' : ''}`}
          value={draftHours}
          inputMode="decimal"
          onChange={(e) => {
            setDraftHours(e.target.value)
            setInvalid(false)
          }}
        />
        <div className="entry-row__actions">
          <button className="btn btn--primary btn--row" onClick={save}>
            {t.common.save}
          </button>
          <button className="btn btn--quiet btn--row" onClick={onCancel}>
            Esc
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="entry-row">
      <div className="entry-row__project">
        <span className="eyebrow">{client?.name}</span>
        <span className="entry-row__name">{project?.name ?? '—'}</span>
      </div>
      <div className="entry-row__note">{entry.note}</div>
      <div className="entry-row__hours mono">{formatHours(entry.hours)}</div>
      <div className="entry-row__actions entry-row__actions--quiet">
        <button className="link-action" onClick={onEdit}>
          {t.common.edit}
        </button>
        <button className="link-action link-action--danger" onClick={onDelete}>
          {t.common.delete}
        </button>
      </div>
    </div>
  )
}
