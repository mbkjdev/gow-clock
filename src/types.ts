export interface Client {
  id: string
  name: string
  monthlyLimit?: number
  archived: boolean
  createdAt: string
}

export interface Project {
  id: string
  clientId: string
  name: string
  rate?: number
  archived: boolean
  createdAt: string
}

export interface Entry {
  id: string
  projectId: string
  date: string // 'YYYY-MM-DD'
  hours: number
  note?: string
  createdAt: string
}

export type PeriodKind = 'thisMonth' | 'lastMonth' | 'custom'

export interface Period {
  kind: PeriodKind
  from: string // 'YYYY-MM-DD'
  to: string // 'YYYY-MM-DD'
}

export type Screen = 'log' | 'reports' | 'manage'
