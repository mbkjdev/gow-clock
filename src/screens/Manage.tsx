import { useMemo, useState } from 'react'
import type { Store } from '../lib/store'
import type { Client, Project } from '../types'
import { entriesToCSV, downloadCSV } from '../lib/csv'
import { today } from '../lib/dates'
import { currencySymbol } from '../lib/format'
import { useI18n } from '../i18n'
import './Manage.css'

interface Props {
  store: Store
}

function NumberCell({
  label,
  value,
  onCommit,
}: {
  label: string
  value?: number
  onCommit: (v: number | null) => void
}) {
  const [draft, setDraft] = useState(value != null ? String(value) : '')
  return (
    <div className="manage__number-cell">
      <span className="manage__number-label">{label}</span>
      <input
        className="input mono manage__number-input"
        value={draft}
        placeholder="—"
        inputMode="decimal"
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => {
          const n = Number(draft.replace(',', '.'))
          if (draft.trim() === '') onCommit(null)
          else if (Number.isFinite(n) && n > 0) onCommit(n)
          else setDraft(value != null ? String(value) : '')
        }}
      />
    </div>
  )
}

function NameInput({ value, onCommit, className }: { value: string; onCommit: (v: string) => void; className?: string }) {
  const [draft, setDraft] = useState(value)
  return (
    <input
      className={`manage__name-input ${className ?? ''}`}
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={() => {
        const v = draft.trim()
        if (v && v !== value) onCommit(v)
        else setDraft(value)
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter') (e.target as HTMLInputElement).blur()
      }}
    />
  )
}

function ProjectRow({ project, store }: { project: Project; store: Store }) {
  const { t } = useI18n()
  if (project.archived) {
    return (
      <div className="manage__project-row manage__project-row--archived">
        <span className="manage__project-name manage__project-name--struck">{project.name}</span>
        <span className="mono manage__archived-tag">{t.manage.archivedTag}</span>
        <button className="link-action" onClick={() => store.updateProject(project.id, { archived: false })}>
          {t.common.restore}
        </button>
      </div>
    )
  }
  return (
    <div className="manage__project-row">
      <NameInput
        value={project.name}
        className="manage__project-name"
        onCommit={(name) => store.updateProject(project.id, { name })}
      />
      <NumberCell
        label={t.manage.rate(currencySymbol())}
        value={project.rate}
        onCommit={(rate) => store.updateProject(project.id, { rate })}
      />
      <button className="link-action" onClick={() => store.updateProject(project.id, { archived: true })}>
        {t.common.archive}
      </button>
    </div>
  )
}

function ClientCard({ client, store, showArchived }: { client: Client; store: Store; showArchived: boolean }) {
  const { t } = useI18n()
  const [addingProject, setAddingProject] = useState(false)
  const [newProject, setNewProject] = useState('')
  const projects = store.projects.filter(
    (p) => p.clientId === client.id && (showArchived || !p.archived),
  )

  const commitProject = async () => {
    const name = newProject.trim()
    if (name) await store.addProject(client.id, name)
    setNewProject('')
    setAddingProject(false)
  }

  return (
    <div className={`card manage__client${client.archived ? ' manage__client--archived' : ''}`}>
      <div className="manage__client-row">
        <NameInput
          value={client.name}
          className="manage__client-name"
          onCommit={(name) => store.updateClient(client.id, { name })}
        />
        <NumberCell
          label={t.manage.monthlyLimit}
          value={client.monthlyLimit}
          onCommit={(monthlyLimit) => store.updateClient(client.id, { monthlyLimit })}
        />
        <button
          className="link-action"
          onClick={() => store.updateClient(client.id, { archived: !client.archived })}
        >
          {client.archived ? t.common.restore : t.common.archive}
        </button>
      </div>
      {projects.map((p) => (
        <ProjectRow key={p.id} project={p} store={store} />
      ))}
      {addingProject ? (
        <div className="manage__add-project-row">
          <input
            autoFocus
            className="input"
            placeholder={t.manage.projectName}
            value={newProject}
            onChange={(e) => setNewProject(e.target.value)}
            onBlur={commitProject}
            onKeyDown={(e) => {
              if (e.key === 'Enter') commitProject()
              if (e.key === 'Escape') {
                setNewProject('')
                setAddingProject(false)
              }
            }}
          />
        </div>
      ) : (
        <button className="manage__add-project link-action" onClick={() => setAddingProject(true)}>
          {t.manage.addProjectPlus}
        </button>
      )}
    </div>
  )
}

export function Manage({ store }: Props) {
  const { t } = useI18n()
  const [showArchived, setShowArchived] = useState(false)
  const [addingClient, setAddingClient] = useState(false)
  const [newClient, setNewClient] = useState('')

  const clients = useMemo(
    () => store.clients.filter((c) => showArchived || !c.archived),
    [store.clients, showArchived],
  )

  const commitClient = async () => {
    const name = newClient.trim()
    if (name) await store.addClient(name)
    setNewClient('')
    setAddingClient(false)
  }

  const exportAll = () => {
    downloadCSV(`hours-all-${today()}.csv`, entriesToCSV(store.entries, store.projects, store.clients))
  }

  const deleteEverything = async () => {
    const confirmed = window.confirm(t.manage.confirmDeleteEverything)
    if (confirmed) await store.deleteEverything()
  }

  return (
    <div className="manage">
      <div className="manage__head">
        <span className="manage__title">{t.manage.title}</span>
        <div className="manage__head-actions">
          <label className="manage__show-archived">
            <input
              type="checkbox"
              checked={showArchived}
              onChange={(e) => setShowArchived(e.target.checked)}
            />
            {t.manage.showArchived}
          </label>
          <button className="link-action link-action--underline" onClick={() => setAddingClient(true)}>
            {t.manage.addClient}
          </button>
        </div>
      </div>

      {clients.map((c) => (
        <ClientCard key={c.id} client={c} store={store} showArchived={showArchived} />
      ))}

      {addingClient ? (
        <div className="card manage__add-client-card">
          <input
            autoFocus
            className="input"
            placeholder={t.manage.clientName}
            value={newClient}
            onChange={(e) => setNewClient(e.target.value)}
            onBlur={commitClient}
            onKeyDown={(e) => {
              if (e.key === 'Enter') commitClient()
              if (e.key === 'Escape') {
                setNewClient('')
                setAddingClient(false)
              }
            }}
          />
        </div>
      ) : (
        <button className="manage__add-client" onClick={() => setAddingClient(true)}>
          {t.manage.addClientPlus}
        </button>
      )}

      <div className="manage__data">
        <span className="manage__data-title">{t.manage.data}</span>
        <div className="manage__data-actions">
          <button className="btn btn--quiet btn--toolbar" onClick={exportAll}>
            {t.manage.exportAll}
          </button>
          <button className="btn btn--danger btn--toolbar" onClick={deleteEverything}>
            {t.manage.deleteEverything}
          </button>
        </div>
      </div>
    </div>
  )
}
