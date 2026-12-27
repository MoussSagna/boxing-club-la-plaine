import { request, sendJson } from '@/lib/api'
import type { ClubDocument, Formula, MembersUpdate, Registration } from '@/types'

export const getSession = () => request<{ connected: boolean }>('admin/session')
export const signIn = (password: string) => request('admin/session', sendJson('POST', { password }))
export const signOut = () => request('admin/session', { method: 'DELETE' })

export const getDocuments = () => request<ClubDocument[]>('admin/documents')
export const uploadDocument = (form: FormData) =>
  request<ClubDocument[]>('admin/documents', { method: 'POST', body: form })
export const setHidden = (id: string, hidden: boolean) =>
  request<ClubDocument[]>('admin/documents', sendJson('PATCH', { id, hidden }))
export const deleteDocument = (id: string) =>
  request<ClubDocument[]>(`admin/documents?id=${encodeURIComponent(id)}`, { method: 'DELETE' })

export type MemberInput = {
  firstName: string
  lastName: string
  email: string
  /** Vide : pas inscrit pour cette saison. */
  formula: Formula | ''
  season: string
}

export const getMembers = () => request<MembersUpdate>('admin/members')
export const addMember = (input: MemberInput) =>
  request<MembersUpdate>('admin/members', sendJson('POST', input))
export const updateMember = (id: string, input: MemberInput) =>
  request<MembersUpdate>('admin/members', sendJson('PATCH', { id, ...input }))
export type RegistrationInput = Omit<Registration, 'formula' | 'licenceNumber'> & { licenceNumber: string }

export const updateRegistration = (memberId: string, input: RegistrationInput) =>
  request<MembersUpdate>('admin/members', sendJson('PUT', { id: memberId, ...input }))
export const createLink = (memberId: string) =>
  request<MembersUpdate>('admin/members', sendJson('POST', { linkFor: memberId }))
export const deleteMember = (id: string) =>
  request<MembersUpdate>(`admin/members?id=${encodeURIComponent(id)}`, { method: 'DELETE' })
