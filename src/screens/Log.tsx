import { useEffect, useMemo, useRef, useState } from 'react'
import { DEFAULT_PROJECT_NAME, DEFAULT_PROJECT_PREFIX, type Store } from '../lib/store'
import type { Project, Screen } from '../types'
import { formatShort, today } from '../lib/dates'
import { formatHours, parseHours, snapQuarter } from '../lib/format'
import { DateStepper } from '../components/DateStepper'
import { ProjectPicker } from '../components/ProjectPicker'
import { EntryRow } from '../components/EntryRow'
import { Toast } from '../components/Toast'
import './Log.css'

const QUICK_STEPS = [0.25, 0.5, 1]

interface Props {
  store: Store
  onNavigate: (s: Screen) => void
}

export function Log({ store, onNavigate }: Props) {
  const [date, setDate] = useState(today())
  const [projectId, setProjectId] = useState<string | null>(null)
  const [hours, setHours] = useState('')
  const [note, setNote] = useState('')
  const [invalid, setInvalid] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [deleted, setDeleted] = useState<Awaited<ReturnType<Store['deleteEntry']>>>(null)
  const hoursRef = useRef<HTMLInputElement>(null)
  const undoTimer = useRef<number | undefined>(undefined)

  const activeProjects = useMemo(() => store.projects.filter((p) => !p.archived), [store.projects])
  const activeClients = useMemo(() => store.clients.filter((c) => !c.archived), [store.clients])
  const visibleProjects = useMemo(
    () => activeProjects.filter((p) => activeClients.some((c) => c.id === p.clientId)),
    [activeProjects, activeClients],
  )
  // Clients with no active project get a placeholder "General" option; the real
  // project is created the first time hours are logged against it.
  const pickableProjects = useMemo<Project[]>(
    () => [
      ...visibleProjects,
      ...activeClients
        .filter((c) => !visibleProjects.some((p) => p.clientId === c.id))
        .map((c) => ({
          id: DEFAULT_PROJECT_PREFIX + c.id,
          clientId: c.id,
          name: DEFAULT_PROJECT_NAME,
          archived: false,
          createdAt: c.createdAt,
        })),
    ],
    [visibleProjects, activeClients],
  )

  // Last 6 distinct project ids by entry date desc.
  const recentIds = useMemo(() => {
    const seen: string[] = []
    const sorted = [...store.entries].sort(
      (a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt),
    )
    for (const e of sorted) {
      if (!seen.includes(e.projectId) && visibleProjects.some((p) => p.id === e.projectId)) seen.push(e.projectId)
      if (seen.length === 6) break
    }
    return seen
  }, [store.entries, visibleProjects])

  // Default selection: most recent project.
  useEffect(() => {
    if (!projectId && recentIds.length > 0) setProjectId(recentIds[0])
  }, [projectId, recentIds])

  const dayEntries = useMemo(
    () =>
      store.entries
        .filter((e) => e.date === date)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    [store.entries, date],
  )
  const dayTotal = dayEntries.reduce((s, e) => s + e.hours, 0)

  const quickAdd = (step: number) => {
    const current = parseHours(hours) ?? 0
    setHours(formatHours(current + step))
    setInvalid(false)
    hoursRef.current?.focus()
  }

  const submit = async () => {
    const h = parseHours(hours)
    if (h === null || !projectId) {
      setInvalid(true)
      hoursRef.current?.focus()
      return
    }
    let targetId = projectId
    if (targetId.startsWith(DEFAULT_PROJECT_PREFIX)) {
      targetId = await store.ensureDefaultProject(targetId.slice(DEFAULT_PROJECT_PREFIX.length))
      setProjectId(targetId)
    }
    await store.addEntry({ date, projectId: targetId, hours: snapQuarter(h), note: note.trim() || undefined })
    setHours('')
    setNote('')
    setInvalid(false)
    hoursRef.current?.focus()
  }

  const handleDelete = async (id: string) => {
    const removed = await store.deleteEntry(id)
    if (removed) {
      setDeleted(removed)
      window.clearTimeout(undoTimer.current)
      undoTimer.current = window.setTimeout(() => setDeleted(null), 6000)
    }
  }

  const handleUndo = async () => {
    if (deleted) {
      await store.restoreEntry(deleted)
      setDeleted(null)
      window.clearTimeout(undoTimer.current)
    }
  }

  const parsedHours = parseHours(hours)

  if (activeClients.length === 0 && !store.loading) {
    const allArchived = store.clients.length > 0
    return (
      <div className="log">
        <div className="card log__empty">
          <div className="log__empty-title">Nothing to log against yet</div>
          <p className="log__empty-body">
            {allArchived
              ? `All ${store.clients.length} of your clients are archived. Restore one in Manage to start logging.`
              : 'Add a client in Manage and you can log against it straight away. Projects are optional.'}
          </p>
          <button className="btn btn--primary btn--toolbar" onClick={() => onNavigate('manage')}>
            Go to Manage
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="log">
      <form
        className="card log__form"
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
      >
        <div className="log__date-row">
          <DateStepper value={date} onChange={setDate} />
          <span className="log__hint mono">Quarter-hour steps</span>
        </div>

        <ProjectPicker
          projects={pickableProjects}
          clients={activeClients}
          recentIds={recentIds}
          value={projectId}
          onChange={setProjectId}
        />

        <div className="log__entry-line">
          <div className="log__hours-group">
            <input
              ref={hoursRef}
              className={`log__hours mono${invalid ? ' log__hours--invalid' : ''}`}
              value={hours}
              placeholder="0.00"
              inputMode="decimal"
              aria-label="Hours"
              onChange={(e) => {
                setHours(e.target.value)
                setInvalid(false)
              }}
              onBlur={() => {
                const h = parseHours(hours)
                if (h !== null) setHours(formatHours(snapQuarter(h)))
              }}
            />
            <div className="log__quick-add">
              {QUICK_STEPS.map((s) => (
                <button key={s} type="button" className="btn btn--quiet btn--sm mono" onClick={() => quickAdd(s)}>
                  +{s}
                </button>
              ))}
            </div>
          </div>
          <div className="log__note-group">
            <label className="field-label" htmlFor="log-note">
              Note <span className="log__optional">optional</span>
            </label>
            <input
              id="log-note"
              className="input input--lg"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
          <button type="submit" className="btn btn--primary log__submit">
            <span className="log__submit-desktop">Log · ⏎</span>
            <span className="log__submit-mobile">
              Log{parsedHours !== null ? ` ${formatHours(snapQuarter(parsedHours))} h` : ''}
            </span>
          </button>
        </div>
      </form>

      <div className="log__day-header">
        <span className="log__day-date">{formatShort(date)}</span>
        <span className="log__day-total mono">{formatHours(dayTotal)} h</span>
      </div>

      {dayEntries.length === 0 ? (
        <div className="log__day-empty">
          <p>No hours logged for {formatShort(date)}.</p>
          <span className="mono log__day-empty-zero">0.00 h</span>
        </div>
      ) : (
        <div className="card log__day-list">
          {dayEntries.map((entry) => {
            const project = store.projects.find((p) => p.id === entry.projectId)
            const client = project ? store.clients.find((c) => c.id === project.clientId) : undefined
            return (
              <EntryRow
                key={entry.id}
                entry={entry}
                project={project}
                client={client}
                projects={store.projects}
                clients={store.clients}
                editing={editingId === entry.id}
                onEdit={() => setEditingId(entry.id)}
                onSave={async (patch) => {
                  await store.updateEntry(entry.id, patch)
                  setEditingId(null)
                }}
                onCancel={() => setEditingId(null)}
                onDelete={() => handleDelete(entry.id)}
              />
            )
          })}
        </div>
      )}

      {deleted && <Toast message="Entry deleted" actionLabel="Undo" onAction={handleUndo} />}
    </div>
  )
}
