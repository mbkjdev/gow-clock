import type { Client, Entry, Project } from '../types'

function escapeCell(v: string): string {
  return /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v
}

export function entriesToCSV(entries: Entry[], projects: Project[], clients: Client[]): string {
  const projectById = new Map(projects.map((p) => [p.id, p]))
  const clientById = new Map(clients.map((c) => [c.id, c]))
  const rows = [['date', 'client', 'project', 'hours', 'note', 'rate', 'amount']]
  const sorted = [...entries].sort((a, b) => a.date.localeCompare(b.date))
  for (const e of sorted) {
    const project = projectById.get(e.projectId)
    const client = project ? clientById.get(project.clientId) : undefined
    const rate = project?.rate
    rows.push([
      e.date,
      client?.name ?? '',
      project?.name ?? '',
      e.hours.toFixed(2),
      e.note ?? '',
      rate != null ? rate.toFixed(2) : '',
      rate != null ? (e.hours * rate).toFixed(2) : '',
    ])
  }
  return rows.map((r) => r.map(escapeCell).join(',')).join('\n') + '\n'
}

export function downloadCSV(filename: string, csv: string): void {
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}
