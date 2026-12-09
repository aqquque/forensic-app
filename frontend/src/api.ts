import axios from 'axios'

export const api = axios.create({ baseURL: '/api' })

export interface CaseSummary {
  id: string
  title: string
  evidenceCount: number
}

export interface Evidence {
  id: string
  type: string
  description: string
  location?: string
  time?: number
  subject?: string
}

export interface CaseDetail {
  id: string
  title: string
  description: string
  subjects: string[]
  locations: string[]
  evidence: Evidence[]
}

export interface EventIn {
  subject: string
  location: string
  time: number
  label?: string
}

export interface CheckResult {
  consistent: boolean
  violations: string[]
  eventCount: number
}

export interface ExpertVersion {
  name: string
  events: EventIn[]
  usedEvidenceIds: string[]
  consistent: boolean
  violations: string[]
  score: number
}

export interface Contradiction {
  evidenceIds: [string, string]
  reason: string
  severity: 'high' | 'medium'
}

export const getCases = () =>
  api.get<CaseSummary[]>('/cases').then(r => r.data)

export const getCase = (id: string) =>
  api.get<CaseDetail>(`/cases/${id}`).then(r => r.data)

export const checkReconstruction = (
  caseId: string,
  body: { events: EventIn[]; usedEvidenceIds: string[]; ignoredEvidenceIds: string[] },
) =>
  api.post<CheckResult>(`/cases/${caseId}/check`, body).then(r => r.data)

export const getExpertVersions = (caseId: string) =>
  api.post<ExpertVersion[]>(`/cases/${caseId}/expert`, {}).then(r => r.data)

export const getForgery = (caseId: string) =>
  api.post<Contradiction[]>(`/cases/${caseId}/forgery`, {}).then(r => r.data)