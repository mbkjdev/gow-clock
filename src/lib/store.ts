import { useCallback, useEffect, useState } from 'react'
import { supabase } from './supabase'
import type { Client, Entry, Project } from '../types'

export const DEFAULT_PROJECT_NAME = 'General'
/** Placeholder id for a client's not-yet-created default project. */
export const DEFAULT_PROJECT_PREFIX = 'default:'

interface ClientRow {
  id: string
  name: string
  monthly_limit: number | null
  archived: boolean
  created_at: string
}
interface ProjectRow {
  id: string
  client_id: string
  name: string
  rate: number | null
  archived: boolean
  created_at: string
}
interface EntryRow {
  id: string
  project_id: string
  date: string
  hours: number
  note: string | null
  created_at: string
}

const toClient = (r: ClientRow): Client => ({
  id: r.id,
  name: r.name,
  monthlyLimit: r.monthly_limit ?? undefined,
  archived: r.archived,
  createdAt: r.created_at,
})
const toProject = (r: ProjectRow): Project => ({
  id: r.id,
  clientId: r.client_id,
  name: r.name,
  rate: r.rate ?? undefined,
  archived: r.archived,
  createdAt: r.created_at,
})
const toEntry = (r: EntryRow): Entry => ({
  id: r.id,
  projectId: r.project_id,
  date: r.date,
  hours: Number(r.hours),
  note: r.note ?? undefined,
  createdAt: r.created_at,
})

export interface Store {
  loading: boolean
  error: string | null
  clients: Client[]
  projects: Project[]
  entries: Entry[]
  addEntry: (e: { date: string; projectId: string; hours: number; note?: string }) => Promise<void>
  updateEntry: (id: string, patch: { projectId: string; hours: number; note?: string }) => Promise<void>
  deleteEntry: (id: string) => Promise<Entry | null>
  restoreEntry: (e: Entry) => Promise<void>
  addClient: (name: string) => Promise<void>
  updateClient: (id: string, patch: { name?: string; monthlyLimit?: number | null; archived?: boolean }) => Promise<void>
  addProject: (clientId: string, name: string) => Promise<void>
  /** Creates the client's "General" project (or returns the existing active one) and returns its id. */
  ensureDefaultProject: (clientId: string) => Promise<string>
  updateProject: (id: string, patch: { name?: string; rate?: number | null; archived?: boolean }) => Promise<void>
  deleteEverything: () => Promise<void>
}

export function useStore(userId: string | null): Store {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [clients, setClients] = useState<Client[]>([])
  const [projects, setProjects] = useState<Project[]>([])
  const [entries, setEntries] = useState<Entry[]>([])

  useEffect(() => {
    if (!userId) return
    let cancelled = false
    setLoading(true)
    Promise.all([
      supabase.from('clients').select('*').order('created_at'),
      supabase.from('projects').select('*').order('created_at'),
      supabase.from('entries').select('*').order('date', { ascending: false }).order('created_at'),
    ]).then(([c, p, e]) => {
      if (cancelled) return
      const firstError = c.error || p.error || e.error
      if (firstError) {
        setError(firstError.message)
      } else {
        setClients((c.data as ClientRow[]).map(toClient))
        setProjects((p.data as ProjectRow[]).map(toProject))
        setEntries((e.data as EntryRow[]).map(toEntry))
        setError(null)
      }
      setLoading(false)
    })
    return () => {
      cancelled = true
    }
  }, [userId])

  const fail = (message: string) => {
    setError(message)
    throw new Error(message)
  }

  const addEntry: Store['addEntry'] = useCallback(async (e) => {
    const { data, error } = await supabase
      .from('entries')
      .insert({ date: e.date, project_id: e.projectId, hours: e.hours, note: e.note || null })
      .select()
      .single()
    if (error) fail(error.message)
    setEntries((prev) => [toEntry(data as EntryRow), ...prev])
  }, [])

  const updateEntry: Store['updateEntry'] = useCallback(async (id, patch) => {
    const { error } = await supabase
      .from('entries')
      .update({ project_id: patch.projectId, hours: patch.hours, note: patch.note || null })
      .eq('id', id)
    if (error) fail(error.message)
    setEntries((prev) =>
      prev.map((e) => (e.id === id ? { ...e, projectId: patch.projectId, hours: patch.hours, note: patch.note } : e)),
    )
  }, [])

  const deleteEntry: Store['deleteEntry'] = useCallback(async (id) => {
    let removed: Entry | null = null
    setEntries((prev) => {
      removed = prev.find((e) => e.id === id) ?? null
      return prev.filter((e) => e.id !== id)
    })
    const { error } = await supabase.from('entries').delete().eq('id', id)
    if (error) fail(error.message)
    return removed
  }, [])

  const restoreEntry: Store['restoreEntry'] = useCallback(async (e) => {
    const { data, error } = await supabase
      .from('entries')
      .insert({ id: e.id, date: e.date, project_id: e.projectId, hours: e.hours, note: e.note || null })
      .select()
      .single()
    if (error) fail(error.message)
    setEntries((prev) => [toEntry(data as EntryRow), ...prev])
  }, [])

  const addClient: Store['addClient'] = useCallback(async (name) => {
    const { data, error } = await supabase.from('clients').insert({ name }).select().single()
    if (error) fail(error.message)
    setClients((prev) => [...prev, toClient(data as ClientRow)])
  }, [])

  const updateClient: Store['updateClient'] = useCallback(async (id, patch) => {
    const row: Record<string, unknown> = {}
    if (patch.name !== undefined) row.name = patch.name
    if (patch.monthlyLimit !== undefined) row.monthly_limit = patch.monthlyLimit
    if (patch.archived !== undefined) row.archived = patch.archived
    const { error } = await supabase.from('clients').update(row).eq('id', id)
    if (error) fail(error.message)
    setClients((prev) =>
      prev.map((c) =>
        c.id === id
          ? {
              ...c,
              name: patch.name ?? c.name,
              monthlyLimit: patch.monthlyLimit === undefined ? c.monthlyLimit : patch.monthlyLimit ?? undefined,
              archived: patch.archived ?? c.archived,
            }
          : c,
      ),
    )
  }, [])

  const addProject: Store['addProject'] = useCallback(async (clientId, name) => {
    const { data, error } = await supabase.from('projects').insert({ client_id: clientId, name }).select().single()
    if (error) fail(error.message)
    setProjects((prev) => [...prev, toProject(data as ProjectRow)])
  }, [])

  const ensureDefaultProject: Store['ensureDefaultProject'] = useCallback(
    async (clientId) => {
      const existing = projects.find(
        (p) => p.clientId === clientId && !p.archived && p.name === DEFAULT_PROJECT_NAME,
      )
      if (existing) return existing.id
      const { data, error } = await supabase
        .from('projects')
        .insert({ client_id: clientId, name: DEFAULT_PROJECT_NAME })
        .select()
        .single()
      if (error) fail(error.message)
      const created = toProject(data as ProjectRow)
      setProjects((prev) => [...prev, created])
      return created.id
    },
    [projects],
  )

  const updateProject: Store['updateProject'] = useCallback(async (id, patch) => {
    const row: Record<string, unknown> = {}
    if (patch.name !== undefined) row.name = patch.name
    if (patch.rate !== undefined) row.rate = patch.rate
    if (patch.archived !== undefined) row.archived = patch.archived
    const { error } = await supabase.from('projects').update(row).eq('id', id)
    if (error) fail(error.message)
    setProjects((prev) =>
      prev.map((p) =>
        p.id === id
          ? {
              ...p,
              name: patch.name ?? p.name,
              rate: patch.rate === undefined ? p.rate : patch.rate ?? undefined,
              archived: patch.archived ?? p.archived,
            }
          : p,
      ),
    )
  }, [])

  const deleteEverything: Store['deleteEverything'] = useCallback(async () => {
    // Cascades take entries and projects with the clients.
    const { error } = await supabase.from('clients').delete().gte('created_at', '1970-01-01')
    if (error) fail(error.message)
    setClients([])
    setProjects([])
    setEntries([])
  }, [])

  return {
    loading,
    error,
    clients,
    projects,
    entries,
    addEntry,
    updateEntry,
    deleteEntry,
    restoreEntry,
    addClient,
    updateClient,
    addProject,
    ensureDefaultProject,
    updateProject,
    deleteEverything,
  }
}
